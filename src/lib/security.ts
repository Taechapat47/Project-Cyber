export type ClassificationLevel = 1 | 2 | 3 | 4;

export const ClassificationLevels = {
  PUBLIC: 1 as ClassificationLevel,
  INTERNAL: 2 as ClassificationLevel,
  CONFIDENTIAL: 3 as ClassificationLevel,
  RESTRICTED: 4 as ClassificationLevel,
};

export const getClassificationName = (level: ClassificationLevel): string => {
  switch (level) {
    case ClassificationLevels.PUBLIC: return 'Guest/Patient';
    case ClassificationLevels.INTERNAL: return 'Nurse';
    case ClassificationLevels.CONFIDENTIAL: return 'Doctor';
    case ClassificationLevels.RESTRICTED: return 'Director';
    default: return 'Unknown';
  }
};

export interface User {
  id: string;
  username: string;
  clearanceLevel: ClassificationLevel;
  password?: string;
}

export interface DataAsset {
  id: string;
  title: string;
  classificationLevel: ClassificationLevel;
  content: string; // This will be encrypted if level is 3 or 4
  createdAt: number;
  ownerId?: string; // For Patient Row-Level Security
}

/**
 * Bell-LaPadula "No Read Up" policy implementation + Row-Level Security
 * Level 1 (Public): Everyone (even guests) can read.
 * Level 2 (Internal): Staff/Doctor/Admin (>= Level 2) can read.
 * Level 3 (Confidential): Doctor/Admin (>= Level 3) can read. Patients (Level 1) can read ONLY IF ownerId matches their ID.
 * Level 4 (Restricted): Admin (Level 4) can read.
 */
export const canReadData = (user: User | null, asset: DataAsset): boolean => {
  const dataLevel = asset.classificationLevel;
  
  if (dataLevel === ClassificationLevels.PUBLIC) return true;
  if (!user) return false;

  // Row-Level Security for Patients (Level 1 viewing Level 3 data)
  if (dataLevel === ClassificationLevels.CONFIDENTIAL && user.clearanceLevel === ClassificationLevels.PUBLIC) {
    return asset.ownerId === user.id;
  }

  return user.clearanceLevel >= dataLevel;
};

/**
 * Rule-based classifier for Hospital Data.
 */
export const autoClassifyData = (content: string): ClassificationLevel => {
  const contentLower = content.toLowerCase();

  // Rules for Restricted (Level 4)
  if (
    /encryption key/i.test(contentLower) ||
    /database password/i.test(contentLower) ||
    /financial account/i.test(contentLower) ||
    /root access/i.test(contentLower)
  ) {
    return ClassificationLevels.RESTRICTED;
  }

  // Rules for Confidential (Level 3)
  if (
    /ehr/i.test(contentLower) ||
    /patient record/i.test(contentLower) ||
    /diagnosis/i.test(contentLower) ||
    /allergy/i.test(contentLower) ||
    /blood test/i.test(contentLower) ||
    /\b\d{13}\b/.test(content) // Thai National ID
  ) {
    return ClassificationLevels.CONFIDENTIAL;
  }

  // Rules for Internal (Level 2)
  if (
    /internal/i.test(contentLower) ||
    /staff schedule/i.test(contentLower) ||
    /sop/i.test(contentLower) ||
    /standard operating procedure/i.test(contentLower)
  ) {
    return ClassificationLevels.INTERNAL;
  }

  // Default to Public (Level 1)
  return ClassificationLevels.PUBLIC;
};
