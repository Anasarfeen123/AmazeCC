import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "jotai";
import { afterEach, expect, it, vi } from "vitest";
import demo from "../../public/data/demoData.json";
import LatestCalendarSubpage from "../components/custom/attendance/LatestCalendarSubpage";

vi.mock("../components/custom/attendance/LatestMonthGrid", () => ({
  default: ({ months, onSelectDay }: any) => (
    <button onClick={() => onSelectDay(months[0].days[0])}>Open test day</button>
  ),
  MonthGridSkeleton: () => null,
}));
vi.mock("../components/custom/attendance/LatestDayDetailSheet", () => ({
  default: () => <div data-testid="day-details">Day details</div>,
}));
afterEach(cleanup);
it("obeys the composable day-details setting in the redesign calendar", () => {
  const props = {
    calendars: demo.calendar.calendars,
    handleCalendarFetch: vi.fn(),
    handleFetchMoodle: vi.fn(),
    onBack: vi.fn(),
    onOpenCirculars: vi.fn(),
  };
  const { rerender } = render(
    <Provider>
      <LatestCalendarSubpage {...props} dayDetailEnabled={false} />
    </Provider>,
  );
  fireEvent.click(screen.getByText("Open test day"));
  expect(screen.queryByTestId("day-details")).toBeNull();
  rerender(
    <Provider>
      <LatestCalendarSubpage {...props} dayDetailEnabled />
    </Provider>,
  );
  fireEvent.click(screen.getByText("Open test day"));
  expect(screen.getByTestId("day-details")).toBeTruthy();
});
it("hides the on-duty shortcut when that feature is disabled", () => {
  const props = {
    calendars: demo.calendar.calendars,
    handleCalendarFetch: vi.fn(),
    handleFetchMoodle: vi.fn(),
    onBack: vi.fn(),
    onOpenCirculars: vi.fn(),
  };
  const { rerender } = render(
    <Provider>
      <LatestCalendarSubpage {...props} odTrackerEnabled={false} />
    </Provider>,
  );
  expect(screen.queryByText("On-duty")).toBeNull();
  rerender(
    <Provider>
      <LatestCalendarSubpage {...props} odTrackerEnabled />
    </Provider>,
  );
  expect(screen.getByText("On-duty")).toBeTruthy();
});
