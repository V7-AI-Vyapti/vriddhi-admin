export type FieldKind = "text" | "textarea" | "integer" | "boolean";

export type ModuleField = {
  key: string;
  label: string;
  kind: FieldKind;
  column?: boolean;
  form?: boolean;
  required?: boolean;
};

export type ModuleFilter = {
  key: string;
  label: string;
};

export type ModuleGroupId = "people" | "skills" | "pathways";

export type ModuleDef = {
  key: string;
  slug: string;
  label: string;
  singular: string;
  description: string;
  group: ModuleGroupId;
  idField: string;
  searchLabel: string;
  filters: ModuleFilter[];
  fields: ModuleField[];
  create: boolean;
  update: boolean;
  delete: boolean;
  sourceKey?: string;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  pageSize?: number;
};

export const MODULE_GROUPS: { id: ModuleGroupId; label: string }[] = [
  { id: "people", label: "People" },
  { id: "skills", label: "Skills" },
  { id: "pathways", label: "Pathways" },
];

type FieldExtra = {
  column?: boolean;
  form?: boolean;
  required?: boolean;
};

function text(key: string, label: string, extra?: FieldExtra): ModuleField {
  return { key, label, kind: "text", ...extra };
}

function area(key: string, label: string, extra?: FieldExtra): ModuleField {
  return { key, label, kind: "textarea", ...extra };
}

function integer(key: string, label: string, extra?: FieldExtra): ModuleField {
  return { key, label, kind: "integer", ...extra };
}

function flag(key: string, label: string, extra?: FieldExtra): ModuleField {
  return { key, label, kind: "boolean", ...extra };
}

function pk(key: string, label: string): ModuleField {
  return integer(key, label);
}

const col = { column: true };
const form = { form: true, required: true };
const optionalForm = { form: true };

export const MODULES: ModuleDef[] = [
  {
    key: "worker",
    slug: "worker",
    label: "Workers",
    singular: "Worker",
    description: "Labourers registered in Vridhi, including contact, skill, and employment details.",
    group: "people",
    idField: "worker_id",
    searchLabel: "SDMS ID",
    filters: [],
    create: false,
    update: false,
    delete: false,
    fields: [
      pk("worker_id", "Worker ID"),
      text("sdms_id", "SDMS ID"),
      text("full_name", "Full name", col),
      text("gender", "Gender"),
      text("date_of_birth", "Date of birth"),
      integer("age", "Age"),
      text("phone", "Phone", col),
      text("email", "Email"),
      text("aadhaar_last4", "Aadhaar last 4"),
      text("languages", "Languages"),
      text("state", "State"),
      text("district", "District"),
      text("city", "City", col),
      text("pin_code", "PIN code"),
      text("sector", "Sector", col),
      text("skill", "Skill"),
      text("job_role", "Job role", col),
      text("qp_code", "QP code"),
      integer("nsqf_level", "NSQF level"),
      text("employment_status", "Employment status", col),
      text("employer_name", "Employer name"),
      text("employer_code", "Employer code"),
      integer("experience_years", "Experience years"),
      integer("monthly_income", "Monthly income"),
      text("highest_qualification", "Highest qualification"),
      text("last_training", "Last training"),
      integer("last_training_year", "Last training year"),
      text("certification_status", "Certification status"),
    ],
  },
  {
    key: "dependent",
    slug: "dependent",
    label: "Dependents",
    singular: "Dependent",
    description: "Family members linked to a worker. Create, update, and delete are available.",
    group: "people",
    idField: "dependent_id",
    searchLabel: "district",
    filters: [{ key: "worker_id", label: "Worker ID" }],
    create: true,
    update: true,
    delete: true,
    fields: [
      pk("dependent_id", "Dependent ID"),
      text("full_name", "Full name", { ...col, ...form }),
      text("relationship", "Relationship", { ...col, ...form }),
      text("gender", "Gender", { ...col, ...form }),
      integer("age", "Age", { ...col, ...form }),
      text("education", "Education", form),
      text("district", "District", { ...col, ...form }),
      integer("worker_id", "Worker ID", { ...col, ...form }),
    ],
  },
  {
    key: "counsellor",
    slug: "counsellor",
    label: "Counsellors",
    singular: "Counsellor",
    description: "Counsellors who guide workers and dependents onto a pathway.",
    group: "people",
    idField: "counsellor_id",
    searchLabel: "registration number",
    filters: [],
    create: false,
    update: false,
    delete: false,
    fields: [
      pk("counsellor_id", "Counsellor ID"),
      text("full_name", "Full name", col),
      text("registration_no", "Registration number", col),
      text("cadre", "Cadre", col),
      text("sector", "Sector", col),
      text("district", "District", col),
      text("phone", "Phone", col),
    ],
  },
  {
    key: "skill",
    slug: "skill",
    label: "Skills",
    singular: "Skill",
    description: "Skill names and the sector they belong to.",
    group: "skills",
    idField: "skill_id",
    searchLabel: "skill name",
    filters: [],
    create: false,
    update: false,
    delete: false,
    fields: [
      pk("skill_id", "Skill ID"),
      text("skill_name", "Skill name", col),
      text("sector", "Sector", col),
    ],
  },
  {
    key: "skill_passport",
    slug: "skill-passport",
    label: "Skill passports",
    singular: "Skill passport",
    description: "A worker's qualification, skill, and experience summary.",
    group: "skills",
    idField: "skill_passport_id",
    searchLabel: "qualification summary",
    filters: [{ key: "worker_id", label: "Worker ID" }],
    create: false,
    update: false,
    delete: false,
    fields: [
      pk("skill_passport_id", "Skill passport ID"),
      text("trade", "Trade", col),
      area("skill_summary", "Skill summary", col),
      area("qualification_summary", "Qualification summary"),
      integer("experience_years", "Experience years", col),
      integer("worker_id", "Worker ID", col),
    ],
  },
  {
    key: "skill_gap",
    slug: "skill-gap",
    label: "Skill gaps",
    singular: "Skill gap",
    description: "Gaps between a worker's current skills and a career goal.",
    group: "skills",
    idField: "skill_gap_id",
    searchLabel: "summary",
    filters: [
      { key: "worker_id", label: "Worker ID" },
      { key: "career_goal_id", label: "Career goal ID" },
      { key: "skill_passport_id", label: "Skill passport ID" },
    ],
    create: false,
    update: false,
    delete: false,
    fields: [
      pk("skill_gap_id", "Skill gap ID"),
      text("trade", "Trade", col),
      text("level", "Level", col),
      area("summary", "Summary", col),
      integer("worker_id", "Worker ID", col),
      integer("career_goal_id", "Career goal ID"),
      integer("skill_passport_id", "Skill passport ID"),
    ],
  },
  {
    key: "qualification",
    slug: "qualification",
    label: "Qualifications",
    singular: "Qualification",
    description: "Education records attached to a worker.",
    group: "skills",
    idField: "qualification_id",
    searchLabel: "board",
    filters: [{ key: "worker_id", label: "Worker ID" }],
    create: false,
    update: false,
    delete: false,
    fields: [
      pk("qualification_id", "Qualification ID"),
      text("qualification_name", "Qualification", col),
      text("board", "Board", col),
      integer("year", "Year", col),
      integer("worker_id", "Worker ID", col),
    ],
  },
  {
    key: "nsqf_qualification",
    slug: "nsqf-qualification",
    label: "NSQF qualifications",
    singular: "NSQF qualification",
    description: "National skill qualifications used to build pathways.",
    group: "skills",
    idField: "nsqf_qualification_id",
    searchLabel: "description",
    filters: [],
    create: false,
    update: false,
    delete: false,
    fields: [
      pk("nsqf_qualification_id", "NSQF qualification ID"),
      text("job_role", "Job role", col),
      text("sector", "Sector", col),
      integer("nsqf_level", "NSQF level", col),
      text("qp_code", "QP code", col),
      text("related_skill", "Related skill"),
      text("pathway_use", "Pathway use"),
      area("description", "Description"),
    ],
  },
  {
    key: "experience",
    slug: "experience",
    label: "Experience",
    singular: "Experience",
    description: "Work history recorded for a worker.",
    group: "skills",
    idField: "experience_id",
    searchLabel: "district",
    filters: [{ key: "worker_id", label: "Worker ID" }],
    create: false,
    update: false,
    delete: false,
    fields: [
      pk("experience_id", "Experience ID"),
      text("role_title", "Role", col),
      text("employer_name", "Employer", col),
      text("district", "District", col),
      integer("years", "Years", col),
      integer("wage_per_day", "Wage per day"),
      integer("worker_id", "Worker ID", col),
    ],
  },
  {
    key: "career_goal",
    slug: "career-goal",
    label: "Career goals",
    singular: "Career goal",
    description: "Goals a worker is aiming for. Create, update, and delete are available.",
    group: "pathways",
    idField: "career_goal_id",
    searchLabel: "goal",
    filters: [{ key: "worker_id", label: "Worker ID" }],
    create: true,
    update: true,
    delete: true,
    fields: [
      pk("career_goal_id", "Career goal ID"),
      area("goal", "Goal", { ...col, ...form }),
      integer("worker_id", "Worker ID", { ...col, ...form }),
    ],
  },
  {
    key: "assessment",
    slug: "assessment",
    label: "Assessments",
    singular: "Assessment",
    description: "Assessment answers for a dependent. Create, update, and delete are available.",
    group: "pathways",
    idField: "assessment_id",
    searchLabel: "answers",
    filters: [{ key: "dependent_id", label: "Dependent ID" }],
    create: true,
    update: true,
    delete: true,
    fields: [
      pk("assessment_id", "Assessment ID"),
      area("answers", "Answers", { ...col, ...form }),
      integer("dependent_id", "Dependent ID", { ...col, ...form }),
    ],
  },
  {
    key: "assessment_result",
    slug: "assessment-result",
    label: "Assessment results",
    singular: "Assessment result",
    description: "Scores and the pathway recommended from an assessment.",
    group: "pathways",
    idField: "assessment_result_id",
    searchLabel: "recommended pathway",
    filters: [
      { key: "dependent_id", label: "Dependent ID" },
      { key: "assessment_id", label: "Assessment ID" },
    ],
    create: false,
    update: false,
    delete: false,
    fields: [
      pk("assessment_result_id", "Assessment result ID"),
      text("recommended_pathway", "Recommended pathway", col),
      integer("enterprise", "Enterprise", col),
      integer("analytical", "Analytical", col),
      integer("creative", "Creative", col),
      integer("dependent_id", "Dependent ID", col),
      integer("assessment_id", "Assessment ID"),
    ],
  },
  {
    key: "pathway",
    slug: "pathway",
    label: "Pathways",
    singular: "Pathway",
    description: "Training and job pathways. Existing pathways can be updated.",
    group: "pathways",
    idField: "pathway_id",
    searchLabel: "pathway kind",
    filters: [],
    create: false,
    update: true,
    delete: false,
    fields: [
      pk("pathway_id", "Pathway ID"),
      text("title", "Title", { ...col, ...optionalForm }),
      text("pathway_kind", "Pathway kind", { ...col, ...optionalForm }),
      text("status", "Status", { ...col, ...optionalForm }),
      text("sector", "Sector", { ...col, ...optionalForm }),
      flag("chosen", "Chosen", optionalForm),
      area("summary", "Summary", optionalForm),
      text("qp_code", "QP code", optionalForm),
      integer("nsqf_level", "NSQF level", optionalForm),
      integer("worker_id", "Worker ID", { ...col, ...optionalForm }),
      integer("dependent_id", "Dependent ID", optionalForm),
      integer("skill_gap_id", "Skill gap ID", optionalForm),
      integer("assessment_result_id", "Assessment result ID", optionalForm),
      integer("counsellor_id", "Counsellor ID", optionalForm),
    ],
  },
  {
    key: "pathway_step",
    slug: "pathway-step",
    label: "Pathway steps",
    singular: "Pathway step",
    description: "Ordered steps inside a pathway.",
    group: "pathways",
    idField: "pathway_step_id",
    searchLabel: "detail",
    filters: [{ key: "pathway_id", label: "Pathway ID" }],
    create: false,
    update: false,
    delete: false,
    fields: [
      pk("pathway_step_id", "Pathway step ID"),
      integer("step_order", "Order", col),
      text("title", "Title", col),
      area("detail", "Detail", col),
      integer("pathway_id", "Pathway ID", col),
    ],
  },
  {
    key: "opportunity",
    slug: "opportunity",
    label: "Opportunities",
    singular: "Opportunity",
    description: "NSQF job roles available as opportunities.",
    group: "pathways",
    idField: "nsqf_qualification_id",
    searchLabel: "sector",
    filters: [],
    sourceKey: "nsqf_qualification",
    sortBy: "nsqf_qualification_id",
    sortOrder: "DESC",
    pageSize: 10,
    create: false,
    update: false,
    delete: false,
    fields: [
      pk("nsqf_qualification_id", "Opportunity ID"),
      text("job_role", "Job role", col),
      text("sector", "Sector", col),
      integer("nsqf_level", "NSQF level", col),
      text("qp_code", "QP code", col),
      text("pathway_use", "Pathway use", col),
      text("related_skill", "Related skill"),
      area("description", "Description"),
    ],
  },
];

export function moduleApiKey(resource: ModuleDef): string {
  return resource.sourceKey ?? resource.key;
}

export function getModule(keyOrSlug: string): ModuleDef | undefined {
  return MODULES.find((module) => module.key === keyOrSlug || module.slug === keyOrSlug);
}

export function modulesInGroup(group: ModuleGroupId): ModuleDef[] {
  return MODULES.filter((module) => module.group === group);
}

export function columnFields(module: ModuleDef): ModuleField[] {
  return module.fields.filter((field) => field.column);
}

export function formFields(module: ModuleDef): ModuleField[] {
  return module.fields.filter((field) => field.form);
}

export function capabilityLine(module: ModuleDef): string {
  if (!module.create && !module.update && !module.delete) {
    return "List and view. The Vridhi API does not expose create, update, or delete for this module.";
  }
  const writes = [
    module.create ? "create" : null,
    module.update ? "update" : null,
    module.delete ? "delete" : null,
  ].filter(Boolean);
  return `List, view, ${writes.join(", ")} on the Vridhi API.`;
}
