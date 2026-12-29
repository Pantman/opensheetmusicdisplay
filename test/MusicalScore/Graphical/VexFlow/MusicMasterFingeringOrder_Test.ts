import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalLabel } from "../../../../src/MusicalScore/Graphical/GraphicalLabel";
import { TestUtils } from "../../../Util/TestUtils";

describe("Chord fingering pitch order", () => {
    let div: HTMLElement;
    afterEach(() => { div?.remove(); });
    const pitches: string[] = ["C", "E", "G"];
    const fingers: string[] = ["1", "2", "4"];
    function note(index: number, chord: boolean, voice: number = 1, values: string[] = [fingers[index]]): string {
        return `<note>${chord ? "<chord/>" : ""}<pitch><step>${pitches[index]}</step><octave>4</octave></pitch>
        <duration>4</duration><voice>${voice}</voice><type>whole</type><notations><technical>
        ${values.map(value => `<fingering>${value}</fingering>`).join("")}</technical></notations></note>`;
    }
    async function labels(notes: string, below: boolean): Promise<string[]> {
        div = TestUtils.getDivElement(document);
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, {autoResize: false, backend: "svg"});
        await osmd.load(`<?xml version="1.0"?><score-partwise version="4.0"><part-list><score-part id="P1">
        <part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes>
        <divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>${below ? "F" : "G"}</sign>
        <line>${below ? 4 : 2}</line></clef></attributes>${notes}</measure></part></score-partwise>`);
        osmd.render();
        const entries: GraphicalLabel[] = osmd.GraphicSheet.findGraphicalMeasure(0, 0).staffEntries[0].FingeringEntries;
        return [...entries].sort((a, b) => a.PositionAndShape.RelativePosition.y - b.PositionAndShape.RelativePosition.y)
            .map(entry => entry.Label.text);
    }
    for (const below of [false, true]) {
        for (const order of [[0, 1, 2], [2, 0, 1], [1, 2, 0]]) {
            it(`stacks ${below ? "below" : "above"} fingerings by pitch for XML order ${order}`, async () => {
                expect(await labels(order.map((index, i) => note(index, i > 0)).join(""), below)).to.deep.equal(["4", "2", "1"]);
            });
        }
        it(`orders simultaneous voices ${below ? "below" : "above"} the staff`, async () => {
            expect(await labels(note(2, false) + "<backup><duration>4</duration></backup>" +
                note(0, false, 2) + note(1, true, 2), below)).to.deep.equal(["4", "2", "1"]);
        });
        it(`retains bulk fingering source order ${below ? "below" : "above"} the staff`, async () => {
            expect(await labels(note(0, false, 1, ["1", "2", "4"]) + note(1, true, 1, []) +
                note(2, true, 1, []), below)).to.deep.equal(["4", "2", "1"]);
        });
    }
});
