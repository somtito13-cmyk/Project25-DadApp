// Dad App — Data Index
// Merges bonus lessons into skill trees and re-exports everything

import { SKILL_TREES, DAILY_TIPS, BADGES } from './skillTrees';
import { BONUS_LESSONS } from './bonusLessons';

// Merge bonus lessons into their respective skill trees
export const MERGED_SKILL_TREES = SKILL_TREES.map((tree) => {
  const bonus = BONUS_LESSONS.find((b) => b.treeId === tree.id);
  if (bonus) {
    return {
      ...tree,
      lessons: [...tree.lessons, ...bonus.lessons],
    };
  }
  return tree;
});

// Re-export everything from one place
export { DAILY_TIPS, BADGES } from './skillTrees';
export { BONUS_LESSONS } from './bonusLessons';
