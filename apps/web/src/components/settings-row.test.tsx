import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SettingsRow } from "./settings-row";

describe("SettingsRow", () => {
    it("should_link_the_label_to_the_control", () => {
        render(
            <SettingsRow id="name" label="Name" description="Your name">
                <input id="name" />
            </SettingsRow>,
        );

        expect(screen.getByLabelText("Name")).toBe(
            document.getElementById("name"),
        );
    });

    it("should_show_the_description", () => {
        render(
            <SettingsRow id="name" label="Name" description="Your name">
                <input id="name" />
            </SettingsRow>,
        );

        expect(screen.getByText("Your name")).toBeInTheDocument();
    });

    it("should_show_the_error_when_given", () => {
        render(
            <SettingsRow id="name" label="Name" error="Name is required">
                <input id="name" />
            </SettingsRow>,
        );

        expect(screen.getByRole("alert")).toHaveTextContent("Name is required");
    });

    it("should_not_show_an_alert_without_an_error", () => {
        render(
            <SettingsRow id="name" label="Name">
                <input id="name" />
            </SettingsRow>,
        );

        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
});
