import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowGraphicalNote } from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowGraphicalNote";
import { TestUtils } from "../../../Util/TestUtils";

describe("Straight TAB doits", () => {
    let div: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(() => { div = TestUtils.getDivElement(document); div.style.width = "1000px"; });
    afterEach(() => { osmd?.clear(); div.remove(); });
    async function render(backend: "svg" | "canvas" = "svg", hidden: boolean = false): Promise<void> {
        const score: Document = TestUtils.getScore("test_tab_straight_doits.musicxml").cloneNode(true) as Document;
        if (hidden) { score.querySelector("part measure note").setAttribute("print-object", "no"); }
        osmd = new OpenSheetMusicDisplay(div, {autoResize: false, backend});
        await osmd.load(score);
        osmd.render();
    }
    function check(): void {
        const paths: SVGGraphicsElement[] = Array.from(div.querySelectorAll(".vf-tab-doit path")) as SVGGraphicsElement[];
        expect(paths).to.have.length(3);
        expect(paths.every(path => {
            const box: DOMRect = path.getBBox();
            return box.width > 10 && box.height > 10;
        })).to.equal(true);
        const note: VexFlowGraphicalNote = osmd.GraphicSheet.MeasureList[1][0].staffEntries[0]
            .graphicalVoiceEntries[0].notes[0] as VexFlowGraphicalNote;
        const chord: SVGGraphicsElement[] = Array.from(note.getSVGGElement().querySelectorAll(".vf-tab-doit path")) as SVGGraphicsElement[];
        expect(chord).to.have.length(2);
        expect(Math.abs(chord[0].getBBox().y - chord[1].getBBox().y)).to.be.greaterThan(5);
        for (const path of paths) { expect(path.getAttribute("d")).not.to.match(/NaN|Infinity/); }
    }
    it("anchors each straight doit at its own chord string, leaving curved/unmarked controls unchanged", async () => {
        await render();
        check();
        osmd.render();
        check();
        div.style.width = "650px";
        osmd.render();
        check();
    });
    it("includes the modifier in note colouring and visibility", async () => {
        await render();
        const note: VexFlowGraphicalNote = osmd.GraphicSheet.MeasureList[0][0].staffEntries[0].graphicalVoiceEntries[0].notes[0] as VexFlowGraphicalNote;
        expect(note.getSVGGElement().querySelectorAll(".vf-tab-doit path")).to.have.length(1);
        note.setColor("#ff0000");
        const path: Element = note.getSVGGElement().querySelector(".vf-tab-doit path");
        expect(getComputedStyle(path).stroke).to.equal("rgb(255, 0, 0)");
        note.setVisible(false);
        expect(getComputedStyle(path).visibility).to.equal("hidden");
    });
    it("omits source-hidden doits unless hidden notes are drawn, and supports canvas", async () => {
        await render("svg", true);
        expect(div.querySelectorAll(".vf-tab-doit path")).to.have.length(2);
        osmd.EngravingRules.RenderHiddenNotes = true;
        osmd.updateGraphic();
        osmd.render();
        check();
        osmd.clear();
        await render("canvas");
        expect(div.querySelector("canvas")).not.to.equal(null);
    });
    it("reserves horizontal space for tails in a dense measure", async () => {
        const score: Document = TestUtils.getScore("test_tab_straight_doits.musicxml").cloneNode(true) as Document;
        const part: Element = score.querySelector("part");
        const measure: Element = part.querySelector("measure");
        const source: Element = measure.querySelector("note").cloneNode(true) as Element;
        source.querySelector("duration").textContent = "1";
        source.querySelector("type").textContent = "eighth";
        measure.querySelector("divisions").textContent = "2";
        for (const note of Array.from(measure.querySelectorAll("note"))) { note.remove(); }
        for (let i: number = 0; i < 8; i++) {
            const note: Element = source.cloneNode(true) as Element;
            if (i % 2 === 1) { note.querySelector("articulations").remove(); }
            measure.append(note);
        }
        part.replaceChildren(measure);
        div.style.width = "420px";
        osmd = new OpenSheetMusicDisplay(div, {autoResize: false});
        await osmd.load(score);
        osmd.render();
        const notes: VexFlowGraphicalNote[] = osmd.GraphicSheet.MeasureList[0][0].staffEntries
            .flatMap(entry => entry.graphicalVoiceEntries.flatMap(voice => voice.notes)) as VexFlowGraphicalNote[];
        expect(notes).to.have.length(8);
        for (let i: number = 0; i < notes.length - 1; i += 2) {
            const tail: DOMRect = notes[i].getSVGGElement().querySelector<SVGGraphicsElement>(".vf-tab-doit path").getBBox();
            const next: DOMRect = (notes[i + 1].getNoteheadSVGs()[0] as unknown as SVGGraphicsElement).getBBox();
            expect(next.x - tail.x - tail.width).to.be.greaterThan(1);
        }
    });
});
