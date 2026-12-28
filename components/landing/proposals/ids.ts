/** The homepage proposals, in the order the review bar lists them. */
export const PROPOSALS = [
  { id: "letter", label: "Letter" },
  { id: "touch", label: "Touch" },
  { id: "day", label: "One day" },
  { id: "sizes", label: "Sizes" },
  { id: "arch", label: "Arch" },
  { id: "apps", label: "Apps" },
  { id: "color", label: "Color" },
  { id: "questions", label: "Questions" },
] as const;

export type ProposalId = (typeof PROPOSALS)[number]["id"];

export function isProposal(id: string): id is ProposalId {
  return PROPOSALS.some((proposal) => proposal.id === id);
}
