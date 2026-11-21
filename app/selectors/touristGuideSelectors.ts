import { RootState } from "@/store";

export const assignmentsSelector = (state: RootState) => state.touristGuide.assignments;
export const loadingAssignmentsSelector = (state: RootState) => state.touristGuide.loadingAssignments;
export const errorAssignmentsSelector = (state: RootState) => state.touristGuide.errorAssignments;
