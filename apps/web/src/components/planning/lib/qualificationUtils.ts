const QUALIFICATION_RANK: Record<string, number> = {
  exam_nurse: 4,
  nurse: 3,
  nurse_assistant: 2,
  care_helper: 1,
};

export function getHighestQualification(quals: string[]): string | null {
  if (quals.length === 0) return null;
  const first = quals[0];
  if (first === undefined) return null;
  return quals.reduce((highest, q) => {
    return (QUALIFICATION_RANK[q] ?? 0) > (QUALIFICATION_RANK[highest] ?? 0)
      ? q
      : highest;
  }, first);
}
