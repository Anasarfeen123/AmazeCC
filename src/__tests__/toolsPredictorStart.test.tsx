import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { createStore, Provider } from "jotai";
import { afterEach, describe, expect, it, vi } from "vitest";
import ToolsTab from "../components/custom/tools/ToolsTab";
import { predictorStartCourseAtom } from "@/store/uiAtoms";

vi.mock("../components/custom/exams/MarksPredictorTab", () => ({
  default: ({ initialCourseCode }: { initialCourseCode?: string }) => (
    <div data-testid="predictor-course">{initialCourseCode ?? "course list"}</div>
  ),
}));

afterEach(cleanup);

describe("opening the marks predictor for an exam", () => {
  it("selects the requested course even when Tools is already mounted, and consumes the request", async () => {
    const store = createStore();
    const props = { marksData: {}, setActiveToolsSubTab: vi.fn() };
    const { rerender, unmount } = render(
      <Provider store={store}>
        <ToolsTab {...props} activeToolsSubTab="overview" />
      </Provider>,
    );
    store.set(predictorStartCourseAtom, "BCSE1234");
    rerender(
      <Provider store={store}>
        <ToolsTab {...props} activeToolsSubTab="marks-predictor" />
      </Provider>,
    );
    await waitFor(() => expect(screen.getByTestId("predictor-course").textContent).toBe("BCSE1234"));
    expect(store.get(predictorStartCourseAtom)).toBeNull();
    unmount();
    render(
      <Provider store={store}>
        <ToolsTab {...props} activeToolsSubTab="marks-predictor" />
      </Provider>,
    );
    expect(screen.getByTestId("predictor-course").textContent).toBe("course list");
  });
});
