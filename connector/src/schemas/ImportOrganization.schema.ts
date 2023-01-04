import {z} from "zod";

export const ImportOrganizationSchema = z.object({
    organizationId: z.number(),
});

export type ImportOrganization = z.infer<typeof ImportOrganizationSchema>;

export const ImportOrganization_Input = ImportOrganizationSchema;

export const ImportOrganization_Output = z.boolean();
