import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BLUEPRINT_LIMITS,
  BLUEPRINT_PATTERNS,
  type SubmissionStatus,
  type SubmissionType,
} from '../config/firebaseSchema';

const COLLECTION_NAME = 'supportSubmissions';

export interface SupportSubmissionRecord {
  id: string;
  ownerId: string;
  type: SubmissionType;
  name: string;
  email: string;
  subject: string;
  deviceInfo: string;
  message: string;
  status: SubmissionStatus;
  adminNote?: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface NewSubmissionPayload {
  ownerId: string;
  type: SubmissionType;
  name: string;
  email: string;
  subject: string;
  deviceInfo: string;
  message: string;
}

function toMillis(value: unknown): number {
  if (value && typeof value === 'object' && 'toMillis' in value) {
    const ts = value as Timestamp;
    return typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now();
  }
  return 0;
}

function sanitizeSubmission(payload: NewSubmissionPayload): NewSubmissionPayload {
  const name = payload.name.trim().slice(0, BLUEPRINT_LIMITS.name.max);
  const email = payload.email.trim().slice(0, BLUEPRINT_LIMITS.email.max);
  const subject = payload.subject.trim().slice(0, BLUEPRINT_LIMITS.subject.max);
  const deviceInfo =
    payload.type === 'bug'
      ? payload.deviceInfo.trim().slice(0, BLUEPRINT_LIMITS.deviceInfo.max)
      : '';
  const message = payload.message.trim().slice(0, BLUEPRINT_LIMITS.message.max);

  if (!BLUEPRINT_PATTERNS.id.test(payload.ownerId)) {
    throw new Error('Invalid user account identifier.');
  }
  if (name.length < BLUEPRINT_LIMITS.name.min) {
    throw new Error(`Name must be at least ${BLUEPRINT_LIMITS.name.min} characters.`);
  }
  if (!BLUEPRINT_PATTERNS.email.test(email)) {
    throw new Error('Please enter a valid email address.');
  }
  if (subject.length < BLUEPRINT_LIMITS.subject.min) {
    throw new Error(`Subject must be at least ${BLUEPRINT_LIMITS.subject.min} characters.`);
  }
  if (payload.type === 'bug' && deviceInfo.length < BLUEPRINT_LIMITS.deviceInfo.bugMin) {
    throw new Error(
      `Android device info must be at least ${BLUEPRINT_LIMITS.deviceInfo.bugMin} characters.`
    );
  }
  if (message.length < BLUEPRINT_LIMITS.message.min) {
    throw new Error(`Details must be at least ${BLUEPRINT_LIMITS.message.min} characters.`);
  }

  return {
    ownerId: payload.ownerId,
    type: payload.type,
    name,
    email,
    subject,
    deviceInfo,
    message,
  };
}

export async function createSupportSubmission(
  payload: NewSubmissionPayload
): Promise<string> {
  const clean = sanitizeSubmission(payload);
  try {
    const docRef = await addDoc(collection(db, COLLECTION_NAME), {
      ...clean,
      status: 'open' as SubmissionStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, COLLECTION_NAME);
  }
}

export async function listSupportSubmissions(
  ownerId: string,
  isAdmin: boolean
): Promise<SupportSubmissionRecord[]> {
  try {
    const q = isAdmin
      ? query(collection(db, COLLECTION_NAME), limit(50))
      : query(
          collection(db, COLLECTION_NAME),
          where('ownerId', '==', ownerId),
          limit(25)
        );

    const snapshot = await getDocs(q);
    const items: SupportSubmissionRecord[] = snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ownerId: String(data.ownerId || ''),
        type: (data.type as SubmissionType) || 'feedback',
        name: String(data.name || ''),
        email: String(data.email || ''),
        subject: String(data.subject || ''),
        deviceInfo: String(data.deviceInfo || ''),
        message: String(data.message || ''),
        status: (data.status as SubmissionStatus) || 'open',
        adminNote: typeof data.adminNote === 'string' ? data.adminNote : undefined,
        createdAtMs: toMillis(data.createdAt),
        updatedAtMs: toMillis(data.updatedAt),
      };
    });

    items.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
  }
}

export async function deleteSupportSubmission(submissionId: string): Promise<void> {
  const docPath = `${COLLECTION_NAME}/${submissionId}`;
  try {
    await deleteDoc(doc(db, COLLECTION_NAME, submissionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function updateSubmissionTriage(
  submissionId: string,
  status: SubmissionStatus,
  adminNote: string
): Promise<void> {
  const docPath = `${COLLECTION_NAME}/${submissionId}`;
  const cleanNote = adminNote.trim().slice(0, BLUEPRINT_LIMITS.adminNote.max);
  try {
    await updateDoc(doc(db, COLLECTION_NAME, submissionId), {
      status,
      adminNote: cleanNote,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}
