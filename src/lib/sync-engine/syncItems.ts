/** What a sync can get, in students' words. Items for removed pages and combined requests are left out. */
export interface SyncItem {
  op: string;
  label: string;
  hint: string;
}

export const SYNC_ITEMS: readonly SyncItem[] = [
  { op: "attendanceMarks", label: "Attendance and marks", hint: "This semester" },
  { op: "marksStats", label: "Class averages", hint: "Used for grade predictions" },
  { op: "ffcs", label: "Exam schedule and FFCS", hint: "Exams, seats, course feedback" },
  { op: "coursePage", label: "Course pages", hint: "Lecture plans and materials" },
  { op: "lms", label: "Moodle", hint: "Assignments and deadlines" },
  { op: "calendar", label: "Academic calendar", hint: "Working days and holidays" },
  { op: "grades", label: "Grades", hint: "CGPA and semester results" },
  { op: "all-grades", label: "Grade history", hint: "Every past semester" },
  { op: "pastAttendance", label: "Past semesters", hint: "Old attendance and marks" },
  { op: "curriculum", label: "Curriculum", hint: "Degree credits and course list" },
  { op: "officialOd", label: "Official OD", hint: "On-duty records" },
  { op: "hostel", label: "Hostel", hint: "Room, mess and laundry" },
  { op: "buses", label: "Bus routes", hint: "College bus timings" },
  { op: "transport", label: "Your bus", hint: "Your transport registration" },
  { op: "circulars", label: "Circulars", hint: "Official notices" },
  { op: "whoami", label: "Your profile", hint: "Personal details and proctor" },
  { op: "fresher", label: "Fresher details", hint: "EPT schedule" },
  { op: "bulk", label: "Registration and fees", hint: "Registration schedule and dues" },
];
