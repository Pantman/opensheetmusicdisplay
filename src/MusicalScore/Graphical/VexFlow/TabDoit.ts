import Vex from "vexflow";
import VF = Vex.Flow;

/** A straight, unpitched upward tail on its own TAB note/chord string. */
export class TabDoit extends VF.Modifier {
    public static get CATEGORY(): string { return "tabdoits"; }
    private formattedXShift: number = 0;

    public static format(doits: TabDoit[], state: {right_shift: number}): boolean {
        if (!doits?.length) { return false; }
        for (const doit of doits) { doit.formattedXShift = state.right_shift; }
        state.right_shift += Math.max(...doits.map(doit => doit.getWidth()));
        return true;
    }

    constructor() {
        super();
        this.setWidth(22);
        this.setPosition(VF.Modifier.Position.RIGHT);
    }

    public getCategory(): string { return TabDoit.CATEGORY; }

    public setModifierContext(context: VF.ModifierContext): this {
        super.setModifierContext(context);
        // VexFlow's instance formatter list is its extension point for new modifier categories (omitted from the typings).
        const formatter: VF.ModifierContext & {PREFORMAT: unknown[]} = context as VF.ModifierContext & {PREFORMAT: unknown[]};
        if (!formatter.PREFORMAT.includes(TabDoit)) { formatter.PREFORMAT.push(TabDoit); }
        return this;
    }

    public draw(): void {
        const context: Vex.IRenderContext = this.getContext();
        const note: VF.TabNote & {render_options: {scale: number}} = this.getNote() as VF.TabNote & {render_options: {scale: number}};
        const start: {x: number, y: number} = note.getModifierStartXY(VF.Modifier.Position.RIGHT, this.getIndex());
        const scale: number = note.render_options.scale ?? 1;
        context.openGroup("tab-doit");
        context.save();
        try {
            context.beginPath();
            context.moveTo(start.x + this.formattedXShift + 2, start.y - 2 * scale);
            context.lineTo(start.x + this.formattedXShift + 18 * scale, start.y - 17 * scale);
            context.stroke();
        } finally {
            context.restore();
            context.closeGroup();
        }
    }
}
