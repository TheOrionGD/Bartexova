import os
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN
from pptx.dml.color import RGBColor

def create_patent_drawings_pptx():
    prs = Presentation()
    prs.slide_width = Inches(10.0)
    prs.slide_height = Inches(7.5)
    blank_slide_layout = prs.slide_layouts[6]

    BLACK = RGBColor(0, 0, 0)
    WHITE = RGBColor(255, 255, 255)
    LIGHT_GRAY = RGBColor(240, 240, 240)
    DARK_GRAY = RGBColor(80, 80, 80)

    def add_title(slide, text):
        tx_box = slide.shapes.add_textbox(Inches(0.5), Inches(0.3), Inches(9.0), Inches(0.6))
        tf = tx_box.text_frame
        p = tf.paragraphs[0]
        p.text = text
        p.font.size = Pt(18)
        p.font.bold = True
        p.font.color.rgb = BLACK
        p.alignment = PP_ALIGN.CENTER

    def add_box(slide, left, top, width, height, text, bg_color=WHITE, text_color=BLACK, font_size=12, bold=False):
        shape = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, left, top, width, height)
        shape.fill.solid()
        shape.fill.fore_color.rgb = bg_color
        shape.line.color.rgb = BLACK
        shape.line.width = Pt(1.5)
        
        tf = shape.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = text
        p.font.size = Pt(font_size)
        p.font.bold = bold
        p.font.color.rgb = text_color
        p.alignment = PP_ALIGN.CENTER
        return shape

    def add_diamond(slide, left, top, width, height, text):
        shape = slide.shapes.add_shape(MSO_SHAPE.DIAMOND, left, top, width, height)
        shape.fill.solid()
        shape.fill.fore_color.rgb = WHITE
        shape.line.color.rgb = BLACK
        shape.line.width = Pt(1.5)
        
        tf = shape.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = text
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = BLACK
        p.alignment = PP_ALIGN.CENTER
        return shape

    def add_arrow(slide, left, top, width, height):
        shape = slide.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, left, top, width, height)
        shape.fill.solid()
        shape.fill.fore_color.rgb = DARK_GRAY
        shape.line.color.rgb = BLACK
        shape.line.width = Pt(1.0)
        return shape

    def add_down_arrow(slide, left, top, width, height):
        shape = slide.shapes.add_shape(MSO_SHAPE.DOWN_ARROW, left, top, width, height)
        shape.fill.solid()
        shape.fill.fore_color.rgb = DARK_GRAY
        shape.line.color.rgb = BLACK
        shape.line.width = Pt(1.0)
        return shape

    # ==========================================
    # SLIDE 1: FIG. 1 - System Architecture
    # ==========================================
    s1 = prs.slides.add_slide(blank_slide_layout)
    add_title(s1, "FIG. 1 — SYSTEM ARCHITECTURE DIAGRAM")
    
    # Outer System Container 100
    add_box(s1, Inches(0.5), Inches(1.0), Inches(9.0), Inches(5.8), "100 — COMPUTER-IMPLEMENTED TRANSACTION-CONTROL SYSTEM", bg_color=LIGHT_GRAY, text_color=BLACK, font_size=14, bold=True)
    
    # Core Processing Components
    add_box(s1, Inches(0.8), Inches(1.8), Inches(2.6), Inches(0.9), "110 — SERVER PROCESSOR\n(Central Execution Unit)", bold=True)
    add_box(s1, Inches(3.7), Inches(1.8), Inches(2.6), Inches(0.9), "120 — SYSTEM MEMORY\n(RAM / Executable Instructions)", bold=True)
    add_box(s1, Inches(6.6), Inches(1.8), Inches(2.6), Inches(0.9), "180 — NETWORK INTERFACE\n(Client Signal Router)", bold=True)

    # Down Arrow to Data Stores
    add_down_arrow(s1, Inches(4.8), Inches(2.85), Inches(0.4), Inches(0.5))

    # Logical Data Stores 130-170
    add_box(s1, Inches(0.8), Inches(3.5), Inches(1.6), Inches(1.8), "130 — GRAPH\nDATA STORE\n(G_t Nodes & Edges)", bold=True, font_size=10)
    add_box(s1, Inches(2.6), Inches(3.5), Inches(1.6), Inches(1.8), "140 — VALUATION\nSTATE STORE\n(V_t & E_t Feedback)", bold=True, font_size=10)
    add_box(s1, Inches(4.4), Inches(3.5), Inches(1.6), Inches(1.8), "150 — SPATIAL-\nTEMPORAL STORE\n(S_t Geo & Schedule)", bold=True, font_size=10)
    add_box(s1, Inches(6.2), Inches(3.5), Inches(1.6), Inches(1.8), "160 — TRANSACTION\nSTATE STORE\n(T_t Lifecycle FSM)", bold=True, font_size=10)
    add_box(s1, Inches(8.0), Inches(3.5), Inches(1.2), Inches(1.8), "170 — LEDGER\nSTORE\n(L_t Append)", bold=True, font_size=10)

    # User Interface 190 at bottom
    add_box(s1, Inches(2.5), Inches(5.6), Inches(5.0), Inches(0.8), "190 — INTERACTIVE CLIENT INTERFACE\n(Renders Proposals & Receives Dual Confirmations)", bold=True)

    # ==========================================
    # SLIDE 2: FIG. 2 - Recursive Graph Traversal
    # ==========================================
    s2 = prs.slides.add_slide(blank_slide_layout)
    add_title(s2, "FIG. 2 — RECURSIVE VARIABLE-LENGTH MULTI-PARTY GRAPH DISCOVERY")

    add_box(s2, Inches(0.8), Inches(1.5), Inches(2.0), Inches(1.2), "PARTICIPANT NODE A\n(Originator 131)\nOffers: Skill 1", bold=True)
    add_arrow(s2, Inches(2.9), Inches(1.9), Inches(0.8), Inches(0.4))
    
    add_box(s2, Inches(3.8), Inches(1.5), Inches(2.0), Inches(1.2), "PARTICIPANT NODE B\n(Node 132)\nOffers: Skill 2", bold=True)
    add_arrow(s2, Inches(5.9), Inches(1.9), Inches(0.8), Inches(0.4))

    add_box(s2, Inches(6.8), Inches(1.5), Inches(2.0), Inches(1.2), "PARTICIPANT NODE C\n(Node 133)\nOffers: Skill 3", bold=True)

    add_down_arrow(s2, Inches(7.6), Inches(2.8), Inches(0.4), Inches(0.8))

    add_box(s2, Inches(6.8), Inches(3.8), Inches(2.0), Inches(1.2), "PARTICIPANT NODE D\n(Node 134)\nOffers: Skill 4", bold=True)
    
    # Left arrow back to A
    shape = s2.shapes.add_shape(MSO_SHAPE.LEFT_ARROW, Inches(2.9), Inches(4.2), Inches(3.7), Inches(0.4))
    shape.fill.solid()
    shape.fill.fore_color.rgb = DARK_GRAY

    add_box(s2, Inches(0.8), Inches(3.8), Inches(2.0), Inches(1.2), "CLOSING EXCHANGE EDGE\n(Node D -> Node A)\nCompletes Cycle L_4", bold=True)

    # Constraints Box
    add_box(s2, Inches(0.8), Inches(5.4), Inches(8.0), Inches(1.2), "SEARCH SPACE CONSTRAINTS:\n1. Traversing depth bounded by configurable maximum: 3 <= N <= N_max (N_max = 5)\n2. Edge compatibility check terminates invalid branches immediately\n3. Bottleneck Leg Score = MIN(Leg_1, Leg_2, ..., Leg_N)", bg_color=LIGHT_GRAY, font_size=11)

    # ==========================================
    # SLIDE 3: FIG. 3 - Valuation Feedback Loop
    # ==========================================
    s3 = prs.slides.add_slide(blank_slide_layout)
    add_title(s3, "FIG. 3 — PERSISTENT VALUATION PREDICTION-ERROR CONTROL LOOP")

    add_box(s3, Inches(0.5), Inches(1.5), Inches(2.6), Inches(1.1), "1. RETRIEVE CURRENT STATE E_t\nFrom Valuation State Store 140", bold=True)
    add_arrow(s3, Inches(3.2), Inches(1.85), Inches(0.6), Inches(0.4))

    add_box(s3, Inches(3.9), Inches(1.5), Inches(2.6), Inches(1.1), "2. COMPUTE CURRENT VALUATION V_t\nV_t = C * M * Ω * E_t", bold=True)
    add_arrow(s3, Inches(6.6), Inches(1.85), Inches(0.6), Inches(0.4))

    add_box(s3, Inches(7.3), Inches(1.5), Inches(2.2), Inches(1.1), "3. EXECUTE TRADE\nObserve H_actual", bold=True)

    add_down_arrow(s3, Inches(8.2), Inches(2.7), Inches(0.4), Inches(0.8))

    add_box(s3, Inches(6.5), Inches(3.6), Inches(3.0), Inches(1.2), "4. PREDICTION-ERROR SIGNAL Q_error\nQ_error = |H_pred - H_act| / max(H_pred, 0.10)", bold=True)

    # Left arrow to feedback update
    shape = s3.shapes.add_shape(MSO_SHAPE.LEFT_ARROW, Inches(3.6), Inches(4.0), Inches(2.7), Inches(0.4))
    shape.fill.solid()
    shape.fill.fore_color.rgb = DARK_GRAY

    add_box(s3, Inches(0.5), Inches(3.6), Inches(3.0), Inches(1.2), "5. PERSISTENT STATE TRANSITION E_{t+1}\nE_{t+1} = clamp(E_t + δ_comp - δ_disp - α*Q_error, 0.70, 1.30)", bold=True)

    add_down_arrow(s3, Inches(1.8), Inches(4.9), Inches(0.4), Inches(0.8))

    add_box(s3, Inches(0.5), Inches(5.8), Inches(8.5), Inches(1.0), "6. STORE UPDATED E_{t+1} IN VALUATION STATE STORE 140 -> RETRIEVED FOR FUTURE VALUATION V_{t+1}", bg_color=LIGHT_GRAY, font_size=12, bold=True)

    # ==========================================
    # SLIDE 4: FIG. 4 - Settlement Dispersion Constraint
    # ==========================================
    s4 = prs.slides.add_slide(blank_slide_layout)
    add_title(s4, "FIG. 4 — AGGREGATE SETTLEMENT-OBLIGATION DISPERSION CONSTRAINT")

    add_box(s4, Inches(0.5), Inches(1.5), Inches(2.5), Inches(1.2), "CANDIDATE CYCLE LEGS\n(Leg 1, Leg 2, ..., Leg N)", bold=True)
    add_arrow(s4, Inches(3.1), Inches(1.9), Inches(0.6), Inches(0.4))

    add_box(s4, Inches(3.8), Inches(1.5), Inches(2.6), Inches(1.2), "CALCULATE OBLIGATIONS O_i\nO_i = q_i * V_i  (Duration * Valuation)", bold=True)
    add_arrow(s4, Inches(6.5), Inches(1.9), Inches(0.6), Inches(0.4))

    add_box(s4, Inches(7.2), Inches(1.5), Inches(2.3), Inches(1.2), "MEAN BASELINE O_bar\nO_bar = (1/N) * Σ O_i", bold=True)

    add_down_arrow(s4, Inches(8.15), Inches(2.8), Inches(0.4), Inches(0.8))

    add_box(s4, Inches(6.5), Inches(3.7), Inches(3.0), Inches(1.2), "COMPUTE DISPERSION Δ_cycle\nΔ_cycle = Σ |O_i - O_bar|", bold=True)

    # Left arrow to Decision Diamond
    shape = s4.shapes.add_shape(MSO_SHAPE.LEFT_ARROW, Inches(4.6), Inches(4.1), Inches(1.7), Inches(0.4))
    shape.fill.solid()
    shape.fill.fore_color.rgb = DARK_GRAY

    add_diamond(s4, Inches(1.8), Inches(3.3), Inches(2.6), Inches(2.0), "DISPERSION TEST\nΔ_cycle <= ε ?\n(ε = 3.50 credits)")

    # Diamond branches
    add_arrow(s4, Inches(0.5), Inches(4.1), Inches(1.2), Inches(0.4))
    add_box(s4, Inches(0.5), Inches(5.6), Inches(3.2), Inches(1.2), "YES: PASS TO PARETO & SPATIAL\n(Admitted to Candidate Set)", bg_color=LIGHT_GRAY, bold=True)

    add_down_arrow(s4, Inches(3.1), Inches(5.4), Inches(0.4), Inches(0.5))
    add_box(s4, Inches(4.2), Inches(5.6), Inches(4.8), Inches(1.2), "NO: DISCARD CANDIDATE CYCLE\n(Pruned from computational state space immediately)", bg_color=LIGHT_GRAY, bold=True)

    # ==========================================
    # SLIDE 5: FIG. 5 - Two-Stage Pareto Optimizer
    # ==========================================
    s5 = prs.slides.add_slide(blank_slide_layout)
    add_title(s5, "FIG. 5 — TWO-STAGE MULTI-OBJECTIVE PARETO OPTIMIZER")

    add_box(s5, Inches(0.5), Inches(1.2), Inches(9.0), Inches(1.2), "INPUT CANDIDATE VECTORS F(x) = [ MatchConfidence, ValuationParity, SpatialSafety, SynergyHarmony ]", bg_color=LIGHT_GRAY, bold=True)

    add_down_arrow(s5, Inches(4.8), Inches(2.5), Inches(0.4), Inches(0.6))

    add_box(s5, Inches(0.5), Inches(3.2), Inches(4.2), Inches(2.4), "STAGE 1: PARETO DOMINANCE FILTER\n\n- Perform pairwise dominance check: x_i ≻ x_j\n- Condition: ∀ k F_k(x_i) >= F_k(x_j) AND ∃ k F_k(x_i) > F_k(x_j)\n- Output: Non-Dominated Pareto Frontier Set P = { x ∈ T | ∄ y ∈ T, y ≻ x }\n- Result: All dominated candidates eliminated", bold=True, font_size=11)

    add_arrow(s5, Inches(4.8), Inches(4.2), Inches(0.5), Inches(0.4))

    add_box(s5, Inches(5.4), Inches(3.2), Inches(4.1), Inches(2.4), "STAGE 2: DETERMINISTIC SCALAR RANKING\n\n- Evaluates scalar decision preference function S(x):\n  S(x) = 0.30 f_match + 0.25 f_parity + 0.25 f_safety + 0.20 f_synergy\n- Applies score sorting to Non-Dominated Set P\n- Output: Deterministically Ranked Proposals", bold=True, font_size=11)

    add_down_arrow(s5, Inches(7.2), Inches(5.7), Inches(0.4), Inches(0.5))

    add_box(s5, Inches(0.5), Inches(6.3), Inches(9.0), Inches(0.9), "FINAL OUTPUT: RANKED NON-DOMINATED TRANSACTION PROPOSALS TRANSMITTED TO CLIENT INTERFACE 190", bg_color=LIGHT_GRAY, bold=True)

    # ==========================================
    # SLIDE 6: FIG. 6 - Transaction Lifecycle FSM
    # ==========================================
    s6 = prs.slides.add_slide(blank_slide_layout)
    add_title(s6, "FIG. 6 — TRANSACTION LIFECYCLE STATE MACHINE (FSM)")

    add_box(s6, Inches(0.8), Inches(1.8), Inches(2.2), Inches(1.2), "STATE 161: PROPOSED\n(Candidate Selected)", bold=True)
    add_arrow(s6, Inches(3.1), Inches(2.2), Inches(0.8), Inches(0.4))

    add_box(s6, Inches(4.0), Inches(1.8), Inches(2.2), Inches(1.2), "STATE 162: VALIDATED\n(Dual Confirmations)", bold=True)
    add_arrow(s6, Inches(6.3), Inches(2.2), Inches(0.8), Inches(0.4))

    add_box(s6, Inches(7.2), Inches(1.8), Inches(2.0), Inches(1.2), "STATE 163: COMMITTED\n(Atomic Context)", bold=True)

    add_down_arrow(s6, Inches(8.0), Inches(3.1), Inches(0.4), Inches(0.8))

    add_box(s6, Inches(7.0), Inches(4.0), Inches(2.4), Inches(1.2), "STATE 164: SETTLED\n(Ledger Append & Balances Updated)", bold=True)

    # Abort state
    add_box(s6, Inches(2.0), Inches(4.0), Inches(3.5), Inches(1.2), "STATE 165: ROLLED_BACK / ABORTED\n(Pre-settlement account state isolated;\nNo partial state committed)", bg_color=LIGHT_GRAY, bold=True)

    # Failure arrows to ROLLED_BACK
    shape = s6.shapes.add_shape(MSO_SHAPE.DOWN_ARROW, Inches(4.9), Inches(3.1), Inches(0.4), Inches(0.8))
    shape.fill.solid()
    shape.fill.fore_color.rgb = DARK_GRAY

    # ==========================================
    # SLIDE 7: FIG. 7 - Atomic Settlement Sequence
    # ==========================================
    s7 = prs.slides.add_slide(blank_slide_layout)
    add_title(s7, "FIG. 7 — ATOMIC DATABASE TRANSACTION SETTLEMENT SEQUENCE")

    # Sequence Swimlanes / Steps
    steps = [
        "1. Open Transactional Database Context (Processor 110)",
        "2. Evaluate Credit Conservation Invariant: Σ Debits == Σ Credits",
        "3. Append Settlement Records to Transaction Ledger 170",
        "4. Update Participant Account Balances in User Store",
        "5. COMMIT Context (If All Operations Succeed) OR ROLLBACK Context (If Any Failure Occurs)"
    ]

    top_pos = 1.3
    for i, step in enumerate(steps):
        is_commit = "COMMIT" in step
        bg = LIGHT_GRAY if is_commit else WHITE
        add_box(s7, Inches(0.8), Inches(top_pos), Inches(8.4), Inches(0.9), step, bg_color=bg, bold=True, font_size=12)
        if i < len(steps) - 1:
            add_down_arrow(s7, Inches(4.8), Inches(top_pos + 0.9), Inches(0.4), Inches(0.3))
        top_pos += 1.2

    # Save Presentation
    output_path = r"o:\Team-Connify-APP\bartexova\patent_assets\patent_drawings_figs_1_to_7.pptx"
    prs.save(output_path)
    print(f"Patent drawings presentation created successfully at: {output_path}")

if __name__ == "__main__":
    create_patent_drawings_pptx()
