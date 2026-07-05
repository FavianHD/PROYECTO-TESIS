export interface Pregnancy {
  id: string;
  userId: string;
  dueDate: Date;
  weeks: number;
  notes?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  pregnancies: Pregnancy[];
}