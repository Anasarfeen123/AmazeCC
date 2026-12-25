/** Home cards that Settings → Home & bottom bar can hide (`settings.homeHidden`). */
export const HOME_CARDS = [
  { id: "now", label: "Now and next class", hint: "The green card with your current or next class" },
  { id: "exams", label: "Exam countdown", hint: "Shows up when exams are close" },
  { id: "stats", label: "Attendance and alerts", hint: "The number cards above your classes" },
  { id: "shortcuts", label: "Shortcuts", hint: "Quick buttons to your pages" },
  { id: "mess", label: "Next meal", hint: "For hostellers: what the mess serves next" },
] as const;

/** Pages the app can open on (module registry ids). */
export const START_PAGES = [
  { value: "home", label: "Home" },
  { value: "calendar", label: "Calendar" },
  { value: "academics-schedule", label: "Exams" },
  { value: "academics", label: "Academics" },
  { value: "hostel", label: "Hostel" },
  { value: "tools-tasks", label: "Tasks" },
  { value: "tools", label: "Tools" },
] as const;
