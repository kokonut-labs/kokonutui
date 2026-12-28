/** The Arch, with a different set of AI parts on its first screen. */
export const ARCHES = [
  { id: "arch", label: "Mix" },
  { id: "arch-create", label: "Create" },
  { id: "arch-pictures", label: "Pictures" },
  { id: "arch-assistant", label: "Assistant" },
  { id: "arch-agents", label: "Agents" },
  { id: "arch-chat", label: "Chat" },
] as const;

/** The other homepage proposals, after the Arch in the review bar. */
export const PROPOSALS = [
  { id: "letter", label: "Letter" },
  { id: "touch", label: "Touch" },
  { id: "day", label: "One day" },
  { id: "sizes", label: "Sizes" },
  { id: "apps", label: "Apps" },
  { id: "color", label: "Color" },
  { id: "questions", label: "Questions" },
] as const;

export type ArchId = (typeof ARCHES)[number]["id"];
export type ProposalId = (typeof PROPOSALS)[number]["id"];

export function isArch(id: string): id is ArchId {
  return ARCHES.some((arch) => arch.id === id);
}

export function isProposal(id: string): id is ProposalId {
  return PROPOSALS.some((proposal) => proposal.id === id);
}
