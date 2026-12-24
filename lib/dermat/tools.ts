import { z } from "zod";
import { readIntakeFields, updateIntake, updateIntakeSchema } from "./intake-update";
import { DermatError } from "./errors";
import {
  addProduct,
  addProductSchema,
  createPatient,
  createPatientSchema,
  deletePatient,
  deleteProduct,
  editPatient,
  editPatientSchema,
  editProduct,
  editProductSchema,
  getProduct,
  homePatients,
  patientById,
} from "./patients";

const patientId = z.string().describe("Patient ID from list_patients.");
const productId = z.string().describe("Product ID from get_patient.");
const onePatient = z.object({ patientId });
const oneProduct = z.object({ patientId, productId });

type Tool = {
  name: string;
  description: string;
  schema: z.ZodType;
  hints: { readOnlyHint: boolean; destructiveHint: boolean };
  run: (args: Record<string, unknown>, origin: string) => Promise<unknown>;
};

const READ = { readOnlyHint: true, destructiveHint: false };
const ADD = { readOnlyHint: false, destructiveHint: false };
const CHANGE = { readOnlyHint: false, destructiveHint: true };

const panelUrl = (origin: string, id: string) => `${origin}/dermat/${id}`;

async function readPatient(id: string, origin: string) {
  const patient = await patientById(id);
  if (!patient) throw new DermatError("Unknown patient.", 404);
  return { patient, intake: await readIntakeFields(patient), url: panelUrl(origin, id) };
}

const TOOLS: Tool[] = [
  {
    name: "list_patients",
    description: "List patients on the dermat panel with their IDs.",
    schema: z.object({}),
    hints: READ,
    run: async (_args, origin) =>
      (await homePatients()).map((p) => ({ id: p.id, name: p.name, phone: p.phone, scanned: p.scanned, call: p.callLabel, url: panelUrl(origin, p.id) })),
  },
  {
    name: "get_patient",
    description: "Read one patient: details, scan scores, current products and intake.",
    schema: onePatient,
    hints: READ,
    run: async (args, origin) => readPatient(onePatient.parse(args).patientId, origin),
  },
  {
    name: "create_patient",
    description: "Create a patient from their name, phone, latest scan and scores. Never guess a score or the patient's sex; ask the user.",
    schema: createPatientSchema,
    hints: ADD,
    run: async (args, origin) => {
      const patient = await createPatient(args);
      return { patient, url: panelUrl(origin, patient.id) };
    },
  },
  {
    name: "edit_patient",
    description: "Change patient details or add a newer scan. Only the fields you send change. Scores and notes replace the whole list.",
    schema: editPatientSchema.extend({ patientId }),
    hints: CHANGE,
    run: async (args, origin) => {
      const patient = await editPatient(onePatient.parse(args).patientId, args);
      return { patient, url: panelUrl(origin, patient.id) };
    },
  },
  {
    name: "delete_patient",
    description: "Permanently delete a patient with their photos, intake, consult and prescription. Ask the user to confirm first. Cannot be undone.",
    schema: onePatient.extend({ confirmName: z.string().describe("The patient's full name, exactly as stored.") }),
    hints: CHANGE,
    run: async (args) => ({ deleted: await deletePatient(onePatient.parse(args).patientId, args.confirmName) }),
  },
  {
    name: "update_intake",
    description:
      'Save intake answers. Only the fields you send change. Use "not confirmed" when the patient has not clearly answered; never guess. It flags the field and keeps any earlier value.',
    schema: updateIntakeSchema.extend({ patientId }),
    hints: CHANGE,
    run: async (args) => ({ intake: await updateIntake(onePatient.parse(args).patientId, args) }),
  },
  {
    name: "add_product",
    description: "Add a product the patient currently uses. A rating is saved as Claude's rating for the doctor to check, and stays off the prescription sheet.",
    schema: addProductSchema.safeExtend({ patientId }),
    hints: ADD,
    run: async (args) => ({ product: await addProduct(onePatient.parse(args).patientId, args, "Claude") }),
  },
  {
    name: "get_product",
    description: "Read one product a patient uses.",
    schema: oneProduct,
    hints: READ,
    run: async (args) => {
      const ids = oneProduct.parse(args);
      return { product: await getProduct(ids.patientId, ids.productId) };
    },
  },
  {
    name: "edit_product",
    description: "Change a product a patient uses. Only the fields you send change. A new rating needs a ratingReason.",
    schema: editProductSchema.extend({ patientId, productId }),
    hints: CHANGE,
    run: async (args) => {
      const ids = oneProduct.parse(args);
      return { product: await editProduct(ids.patientId, ids.productId, args, "Claude") };
    },
  },
  {
    name: "delete_product",
    description: "Permanently delete a product and its photo from a patient. Ask the user to confirm first.",
    schema: oneProduct,
    hints: CHANGE,
    run: async (args) => {
      const ids = oneProduct.parse(args);
      return { deleted: await deleteProduct(ids.patientId, ids.productId) };
    },
  },
];

export const toolList = () =>
  TOOLS.map(({ name, description, schema, hints }) => ({
    name,
    description,
    inputSchema: z.toJSONSchema(schema, { io: "input" }),
    annotations: { ...hints, openWorldHint: false },
  }));

export const findTool = (name: unknown) => TOOLS.find((tool) => tool.name === name);
