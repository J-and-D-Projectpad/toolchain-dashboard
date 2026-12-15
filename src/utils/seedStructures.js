export const REF_PREFIX = "__REF__:";

export const SEED_STRUCTURES = [
  {
    id: "Data Import String",
    name: "Data Import String",
    description: "",
    type: 0,
    subType: 2,
    fields: [
      { name: "templateName", displayName: "Name of Template", type: "string" },
      {
        name: "incomingStructureId",
        displayName: "ID of incoming structure",
        type: "string",
      },
      { name: "importString", displayName: "Import String", type: "string" },
    ],
  },
  {
    id: "Data Import Template",
    name: "Data Import Template",
    description:
      "This document describes what data can be imported from which structures.",
    type: 0,
    subType: 1,
    fields: [
      {
        name: "toolID",
        displayName: "ID of tool importing into",
        type: "string",
      },
      {
        name: "structures",
        displayName: "Structures",
        type: "array",
        items: "__REF__:Data Import String",
      },
    ],
  },
  {
    id: "Documents Flow Recommendation",
    name: "Documents Flow Recommendation",
    description:
      "Recommended document flows between tool structures (declared-flow side of the flow view).",
    type: 0,
    subType: 3,
    fields: [
      {
        name: "flows",
        displayName: "Flows",
        type: "array",
        items: "object",
      },
    ],
  },
  {
    id: "Tool Definition",
    name: "Tool Definition",
    description: "Configuration document for toolchain tools.",
    type: 0,
    subType: 0,
    fields: [
      { name: "name", displayName: "Name", type: "string" },
      { name: "description", displayName: "Description", type: "string" },
      { name: "url", displayName: "URL", type: "string" },
      { name: "responsible", displayName: "Responsible", type: "string" },
      { name: "icon", displayName: "Icon", type: "string" },
      {
        name: "incomingDataStructureIDs",
        displayName: "Incoming Structures",
        type: "array",
        items: "string",
      },
      {
        name: "outgoingDataStructureIDs",
        displayName: "Outgoing Structures",
        type: "array",
        items: "string",
      },
      { name: "assignments", displayName: "Assignments", type: "object" },
    ],
  },
];
