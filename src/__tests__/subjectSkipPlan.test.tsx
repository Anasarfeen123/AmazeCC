import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import SubjectSkipPlan from "@/components/custom/attendance/SubjectSkipPlan";

const days = (n: number) => Array.from({ length: n }, (_, i) => new Date(2027, 0, 4 + i));

it("answers first, then follows the classes tapped, one window at a time", () => {
  render(
    <SubjectSkipPlan
      windows={[
        { id: "CAT2", label: "CAT II", dates: days(14) },
        { id: "LID", label: "FAT", dates: days(26) },
      ]}
      attended={5}
      total={7}
      isLab={false}
      target={75}
    />,
  );
  expect(screen.getByText("You can skip 3 of 14")).toBeTruthy();
  const skip = (n: number) => fireEvent.click(screen.getAllByRole("button", { name: /^Skip / })[n]);
  skip(0);
  skip(0);
  skip(0);
  expect(screen.getByText("Skip 3, finish at 76%")).toBeTruthy();
  expect(screen.getByText("That is the most you can skip.")).toBeTruthy();
  skip(0);
  expect(screen.getByText("That is 1 too many for 75%.")).toBeTruthy();
  // The same dates carry over to the longer window.
  fireEvent.click(screen.getByRole("button", { name: "Till FAT" }));
  expect(screen.getByText(/^Skip 4, finish at/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Clear" }));
  expect(screen.getByText(/You can skip \d+ of 26/)).toBeTruthy();
});
