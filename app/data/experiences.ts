import { jobs } from "./portfolio";
export interface Experience {
  role: string;
  company: string;
  period: string;
}

export const experiences: Experience[] = jobs.map(({ name, role, period }) => ({
  company: name,
  role,
  period,
}));
