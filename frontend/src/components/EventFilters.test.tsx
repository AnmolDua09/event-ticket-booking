import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { EventFilters } from "./EventFilters";

describe("EventFilters", () => {
  it("submits the entered criteria", async () => {
    const onSearch = vi.fn();
    render(<EventFilters onSearch={onSearch} />);

    await userEvent.type(screen.getByLabelText("Search"), "rock");
    await userEvent.selectOptions(screen.getByLabelText("Category"), "concert");
    await userEvent.type(screen.getByLabelText("Max price"), "100");
    await userEvent.click(screen.getByRole("button", { name: "Search" }));

    expect(onSearch).toHaveBeenCalledWith(
      expect.objectContaining({ q: "rock", category: "concert", maxPrice: "100" }),
    );
  });

  it("clears all criteria on reset", async () => {
    const onSearch = vi.fn();
    render(<EventFilters onSearch={onSearch} />);

    await userEvent.type(screen.getByLabelText("Search"), "rock");
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));

    expect(screen.getByLabelText("Search")).toHaveValue("");
    expect(onSearch).toHaveBeenLastCalledWith({});
  });
});
