"use client";
import { useState, useEffect } from "react";
import LatestAcademicsPage from "./LatestAcademicsPage";
import { useDesignSystemId } from "@/lib/designSystem/useDesignSystem";
import SimplifiedAcademicsPage from "./SimplifiedAcademicsPage";
import LatestCourseDetailSubpage from "./LatestCourseDetailSubpage";
import CourseDetailSubpage from "./CourseDetailSubpage";
import { Creds } from "./courseHelpers";
import { getTypedStorageItem, removeTypedStorageItem } from "@/lib/storage";
import { extractBaseCourseCode } from "@/lib/courseNormalizer";

export default function CourseDashboard({
  marksData,
  attendanceData,
  allGradesData,
  pastSemesterData,
  loginToVTOP,
  setActiveSubTab,
  calendars,
  decimalValues,
  isDayscholarWithBus,
  targetCourseCode,
  targetTab,
  onClearTarget,
  resetKey,
  gradesData,
  startOnPast,
  onSyncGrades,
  onSyncMarks,
}: {
  marksData: any;
  attendanceData: any;
  allGradesData?: any;
  pastSemesterData?: any;
  loginToVTOP: () => Promise<Creds>;
  setActiveSubTab: (tab: string) => void;
  calendars?: any;
  decimalValues?: boolean;
  isDayscholarWithBus?: boolean;
  targetCourseCode?: string;
  targetTab?: string;
  onClearTarget?: () => void;
  resetKey?: number;
  gradesData?: any;
  startOnPast?: boolean;
  onSyncGrades?: () => void;
  onSyncMarks?: () => void;
}) {
  const isNewLook = useDesignSystemId() === "neobrutalism";
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [initialTab, setInitialTab] = useState(isNewLook ? "auto" : "overview");

  useEffect(() => {
    if (resetKey !== undefined && resetKey > 0) {
      setSelectedCode(null);
      setInitialTab(isNewLook ? "auto" : "overview");
      onClearTarget?.();
    }
  }, [resetKey, onClearTarget, isNewLook]);

  useEffect(() => {
    // 1. Target from props
    if (targetCourseCode) {
      const cleanCode = extractBaseCourseCode(targetCourseCode) || targetCourseCode.replace(/\([LPT]\)$/i, "").trim();
      setSelectedCode(cleanCode);
      if (targetTab) {
        setInitialTab(targetTab);
      }
      if (onClearTarget) onClearTarget();
      return;
    }

    // 2. Target from typed storage
    try {
      const rawTarget = getTypedStorageItem("course_dashboard_target");
      const rawTab = getTypedStorageItem("course_dashboard_tab");
      if (rawTarget) {
        let code = String(rawTarget);
        let tab = rawTab || (isNewLook ? "auto" : "overview");
        if (typeof rawTarget === "string" && rawTarget.startsWith("{")) {
          try {
            const parsed = JSON.parse(rawTarget);
            if (parsed.courseCode) code = parsed.courseCode;
            if (parsed.targetTab) tab = parsed.targetTab;
          } catch {}
        }
        const cleanCode = extractBaseCourseCode(code) || code.replace(/\([LPT]\)$/i, "").trim();
        setSelectedCode(cleanCode);
        if (tab) {
          setInitialTab(tab);
        }
        removeTypedStorageItem("course_dashboard_target");
        removeTypedStorageItem("course_dashboard_tab");
      }
    } catch {}
  }, [targetCourseCode, targetTab, onClearTarget, isNewLook]);

  const handleSelectCourse = (code: string) => {
    setSelectedCode(code);
    setInitialTab(isNewLook ? "auto" : "overview");
  };

  // ---- LANDING VIEW: ALL COURSES & MARKS ----
  if (!selectedCode) {
    if (isNewLook)
      return (
        <LatestAcademicsPage
          marksData={marksData}
          allGradesData={allGradesData}
          pastSemesterData={pastSemesterData}
          attendanceData={attendanceData}
          loginToVTOP={loginToVTOP}
          setActiveSubTab={setActiveSubTab}
          gradesData={gradesData}
          startOnPast={startOnPast}
          onSyncGrades={onSyncGrades}
          onSyncMarks={onSyncMarks}
          onSelectCourse={handleSelectCourse}
        />
      );
    return (
      <SimplifiedAcademicsPage
        marksData={marksData}
        allGradesData={allGradesData}
        pastSemesterData={pastSemesterData}
        attendanceData={attendanceData}
        loginToVTOP={loginToVTOP}
        setActiveSubTab={setActiveSubTab}
        decimalValues={decimalValues}
        onSelectCourse={(courseCode) => handleSelectCourse(courseCode)}
      />
    );
  }

  const DetailComponent = isNewLook ? LatestCourseDetailSubpage : CourseDetailSubpage;
  return (
    <DetailComponent
      marksData={marksData}
      attendanceData={attendanceData}
      allGradesData={allGradesData}
      pastSemesterData={pastSemesterData}
      loginToVTOP={loginToVTOP}
      setActiveSubTab={setActiveSubTab}
      calendars={calendars}
      decimalValues={decimalValues}
      isDayscholarWithBus={isDayscholarWithBus}
      selectedCode={selectedCode}
      initialTab={initialTab}
      onBack={() => setSelectedCode(null)}
    />
  );
}
