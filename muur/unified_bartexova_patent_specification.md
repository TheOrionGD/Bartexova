# FORM 2 — COMPLETE SPECIFICATION (RECTIFIED MASTER DRAFT)

**THE PATENTS ACT, 1970 (39 OF 1970) & THE PATENTS RULES, 2003**  
*(See Section 10 and Rule 13)*

---

### 1. TITLE OF THE INVENTION
**COMPUTER-IMPLEMENTED GRAPH-STATE PROCESSING SYSTEM FOR CONSTRAINED MULTI-PARTY TRANSACTION CONFIGURATION GENERATION, PERSISTENT STATE FEEDBACK COMPUTATION AND ATOMIC MULTI-RECORD SETTLEMENT**

---

### 2. FIELD OF THE INVENTION
The present invention relates to computer-implemented transaction-control systems and data structure processing. More particularly, the invention relates to graph-based processing of multi-party transaction configurations, persistent state-dependent valuation processing, spatial-temporal constraint evaluation, multi-objective candidate optimization, and atomic multi-record transaction settlement using persistent electronic data stores and transaction state management under the Patents Act, 1970, Patents Rules, 2003, and the Indian Patent Office Guidelines for Examination of Computer-Related Inventions (CRIs), 2025.

---

### 3. BACKGROUND OF THE INVENTION AND TECHNICAL PROBLEM
Computer-implemented transaction platforms maintain heterogeneous transaction data comprising participant records, exchange attributes, graph relationships, spatial data, temporal availability data, valuation state data and transaction state data across one or more electronic data stores.

In a multi-party transaction environment, candidate transaction configurations may be represented as directed paths and closed cycles in a graph. Identified prior-art references (such as US20240257238A1, US20080103987A1, US8645203B2, and US8533846B2) describe methods for discovering trade circles or multi-level loops over communications networks using path vectors or graph tables. However, unrestricted enumeration of such paths causes the number of candidate states to increase rapidly ($O(V^{N_{\max}})$) with graph size and permitted traversal depth, resulting in increased processor operations, memory utilization, database access operations and transaction-processing latency.

Further, multi-party transaction settlement requires coordinated modification of multiple persistent records, including participant account states, transaction states and ledger records. Independent modification of such records may result in an intermediate state in which only a subset of required modifications has been persisted following an execution failure.

In addition, systems incorporating valuation parameters (such as US12008559B1 and US10650332B1) calculate parameters independently for each execution without retaining transaction-outcome duration error information for subsequent valuation processing. Consequently, previously observed execution characteristics are not incorporated into subsequent transaction-state computation.

There is therefore a need for a computer-implemented transaction-control architecture in which graph traversal, state-dependent numerical processing, candidate-state pruning, spatial-temporal computation, and transactional database state management cooperate to control the computational processing and persistence of multi-party transaction states. Specifically, a system is required to reduce graph-derived candidate states before computationally expensive processing using an aggregate settlement-obligation dispersion constraint ($\Delta_{\text{cycle}} \le \epsilon$), maintain persistent state-dependent valuation feedback parameters ($E_t \rightarrow E_{t+1}$) across successive transaction executions, and perform coordinated multi-record settlement operations such that either all required state modifications are committed or none of the corresponding modifications become a committed transaction state.

---

### 4. OBJECTS OF THE INVENTION
1. To provide a computer-implemented transaction-control system that maintains persistent state-dependent valuation parameters and uses the parameters during subsequent transaction-state processing.
2. To provide computational search-space pruning by evaluating an aggregate settlement-obligation dispersion constraint during multi-party graph traversal.
3. To establish a persistent closed-loop valuation feedback control loop that recalibrates valuation parameters based on normalized prediction-error signals derived from actual completed transaction durations.
4. To implement a two-stage Pareto dominance and deterministic preference ranking pipeline to eliminate dominated transaction candidate states prior to settlement.
5. To provide atomic consistency of credit ledger records and participant account states during transaction settlement.

---

### 5. SUMMARY OF THE INVENTION
The present invention provides a computer-implemented transaction-control system comprising a server processor communicatively coupled to a plurality of logical electronic data stores, including a graph data store, a valuation state store, a spatial-temporal data store, a transaction state store, and an append-only transaction ledger. 

The server processor constructs a directed transaction graph from stored transaction relationship data and identifies bounded-length circular transaction configurations ($3 \le N \le N_{\max}$, where $N_{\max} = 5$ in a preferred implementation). Candidate configurations are successively processed using graph feasibility conditions, aggregate settlement-obligation dispersion constraints, spatial-temporal feasibility conditions and multi-dimensional candidate-state processing.

A persistent valuation state $E_t$ is retrieved during candidate prediction and valuation for transaction configuration $t$. Following transaction execution and completion, an updated feedback state $E_{t+1}$ is calculated based on an observed duration error signal $Q_{\text{error}}$ and stored in the valuation state store. The updated state $E_{t+1}$ is retrieved during subsequent candidate valuation processing for a subsequent transaction configuration $t+1$.

The server processor determines a non-dominated subset of candidate transaction states and performs deterministic scalar ranking of the subset. A selected transaction configuration is subsequently processed through transaction states and corresponding account-state and ledger modifications are performed within a database transaction context. Upon failure of a required settlement operation, the database transaction context is aborted so that the corresponding modifications are not committed.

---

### 6. BRIEF DESCRIPTION OF THE DRAWINGS
The accompanying drawings, which are incorporated in and constitute a part of this specification, illustrate embodiments of the invention and are provided as editable vector slides in `patent_drawings_figs_1_to_7.pptx`:

- **FIG. 1** is a block diagram illustrating the overall transaction-control system architecture 100, processor 110, memory 120, and logical data stores 130–170.
- **FIG. 2** is a schematic diagram illustrating recursive variable-length multi-party circular transaction path discovery ($3 \le N \le 5$) over graph data store 130.
- **FIG. 3** is a control flow diagram illustrating the closed-loop persistent valuation prediction-error feedback loop ($E_t \rightarrow E_{t+1}$) in valuation state store 140.
- **FIG. 4** is a data flow diagram illustrating the aggregate settlement-obligation dispersion constraint ($\Delta_{\text{cycle}} \le \epsilon$).
- **FIG. 5** is a multi-dimensional objective space plot illustrating Stage 1 Pareto dominance filtering ($\mathcal{P}$) and Stage 2 deterministic preference ranking.
- **FIG. 6** is a state transition diagram illustrating the transaction state machine lifecycle (PROPOSED $\rightarrow$ VALIDATED $\rightarrow$ COMMITTED $\rightarrow$ SETTLED / ROLLED_BACK) in transaction state store 160.
- **FIG. 7** is a transactional sequence diagram illustrating atomic database transaction execution and ledger commitments in transaction ledger 170.

---

### 7. DETAILED DESCRIPTION OF THE PREFERRED EMBODIMENTS

#### 7.1 System Architecture & Data Stores (FIG. 1)
Referring to **FIG. 1**, the computer-implemented transaction-control system 100 comprises a server processor 110, memory 120, network communication interface 180, user interface 190, and a plurality of logical electronic data stores 130–170:
- **Graph Data Store 130 ($G_t$):** Stores participant nodes $U$ and directed exchange edges $E$. An edge $U_i \rightarrow U_j$ is generated when $U_i$'s offered attribute is compatible with $U_j$'s requested attribute.
- **Valuation State Store 140 ($V_t$):** Stores intrinsic complexity parameters $C(S)$, participant trust parameters $M(P)$, dynamic demand-supply parameters $\Omega$, and persistent feedback states $E_t(S, P)$.
- **Spatial-Temporal Data Store 150 ($S_t$):** Stores participant geographic coordinates, venue amenity infrastructure attributes, and availability vectors.
- **Transaction State Store 160 ($T_t$):** Manages multi-party transaction lifecycle states (PROPOSED, VALIDATED, COMMITTED, SETTLED, ROLLED_BACK).
- **Append-Only Transaction Ledger 170 ($L_t$):** Stores committed, append-only credit ledger transaction records.

#### 7.2 Graph Traversal & Search-Space Pruning (FIG. 2)
Referring to **FIG. 2**, the server processor 110 executes recursive Depth-First Search (DFS) traversal over graph data store 130 to identify circular exchange configurations $A \rightarrow B \rightarrow C \rightarrow \dots \rightarrow A$ of cycle length $3 \le N \le N_{\max}$ (where $N_{\max} = 5$ in a preferred implementation). 

During traversal, the processor 110 maintains a traversal state comprising a current participant node, an originating participant node, a traversal depth, a set of visited participant identifiers, and accumulated candidate parameters. The processor 110 terminates a traversal branch when traversal depth reaches $N_{\max} = 5$, when an exchange-edge compatibility condition fails, or when a branch-specific settlement-obligation condition cannot be satisfied. A closed path is admitted for subsequent processing when a closing edge connects the terminal participant node to the originating participant node.

#### 7.3 Persistent Adaptive Valuation Engine & Prediction-Error Feedback Controller (FIG. 3)
Referring to **FIG. 3**, candidate prediction and post-transaction feedback updates are decoupled into distinct operational phases:

##### Phase A — Candidate Valuation & Prediction Phase (Transaction Step t):
During processing and valuation of candidate transaction configurations at step $t$, the processor 110 retrieves current persistent feedback state $E_t(S, P)$ from valuation state store 140 and calculates composite valuation $V_t(S, P, \mathcal{D}, t, L)$:

$$V_t(S, P, \mathcal{D}, t, L) = C(S) \times M(P) \times \Omega(S, \mathcal{D}, t, L) \times E_t(S, P)$$

where $S$ represents an exchange attribute or skill classification, $P$ represents a participant identifier, $\mathcal{D}$ represents stored demand and supply observations, $t$ represents a temporal processing parameter, $L$ represents a spatial or location parameter, $C(S)$ represents an attribute-complexity parameter, $M(P)$ represents a participant-associated reliability parameter, $\Omega$ represents a dynamically computed demand-to-supply parameter, and $E_t(S, P)$ represents the current persistent feedback state.

##### Phase B — Post-Transaction Feedback Phase (Transaction Step t+1 Update):
Following execution and completion of the selected transaction, observed duration $H_{\text{actual}}$ is compared against predicted duration $H_{\text{predicted}}$ to calculate a normalized prediction error signal $Q_{\text{error}}$:

$$Q_{\text{error}} = \frac{|H_{\text{predicted}} - H_{\text{actual}}|}{\max(H_{\text{predicted}}, 0.10)}$$

The persistent feedback state $E_t$ is updated to $E_{t+1}$ and written back to valuation state store 140:

$$E_{t+1}(S, P) = \text{clamp}\left( E_t(S, P) + \delta_{\text{comp}} - \delta_{\text{disp}} - \alpha \cdot Q_{\text{error}}, \; 0.70, \; 1.30 \right)$$

where $\delta_{\text{comp}}$ represents a stored compensation adjustment associated with observed completion characteristics, $\delta_{\text{disp}}$ represents a stored adjustment associated with deviation of observed settlement characteristics, and $\alpha$ is a scaling factor.

During subsequent valuation processing for a candidate transaction configuration at step $t+1$, the processor 110 retrieves $E_{t+1}(S, P)$ to evaluate:

$$V_{t+1}(S, P, \mathcal{D}, t+1, L) = C(S) \times M(P) \times \Omega(S, \mathcal{D}, t+1, L) \times E_{t+1}(S, P)$$

#### 7.4 Aggregate Settlement-Obligation Dispersion Constraint (FIG. 4)
Referring to **FIG. 4**, for each exchange leg $i$ in a candidate cycle, the participant settlement obligation is $O_i = q_i \cdot V_{i, t}$ (where $q_i$ represents requested service duration in hours). The mean cycle settlement baseline is:

$$\bar{O} = \frac{1}{N} \sum_{i=1}^N (q_i \cdot V_{i, t})$$

The aggregate settlement-obligation dispersion $\Delta_{\text{cycle}}$ is:

$$\Delta_{\text{cycle}} = \sum_{i=1}^N |O_i - \bar{O}|$$

Candidate configurations having a dispersion value $\Delta_{\text{cycle}}$ exceeding a stored threshold $\epsilon = 3.50$ credits are discarded prior to multi-objective optimization.

#### 7.5 Two-Stage Pareto Candidate Processing (FIG. 5)
Referring to **FIG. 5**, candidate state vectors $\mathbf{F}(\mathbf{x}) = [f_{\text{match}}, f_{\text{parity}}, f_{\text{safety}}, f_{\text{synergy}}]^T$ undergo two-stage processing. Each objective channel is normalized such that a greater numerical value represents a preferable candidate state:
- **Stage 1 (Pareto Dominance Filter):** Candidate $\mathbf{x}_i$ dominates $\mathbf{x}_j$ ($\mathbf{x}_i \succ \mathbf{x}_j$) iff $\forall k, F_k(\mathbf{x}_i) \ge F_k(\mathbf{x}_j)$ and $\exists k, F_k(\mathbf{x}_i) > F_k(\mathbf{x}_j)$. Yields non-dominated candidate subset $\mathcal{P} = \{x \in \mathcal{T} \mid \nexists y \in \mathcal{T}, y \succ x\}$.
- **Stage 2 (Deterministic Preference Ranking):** Candidates in $\mathcal{P}$ are ranked using stored scalar preference decision score $S(\mathbf{x}) = 0.30 f_{\text{match}} + 0.25 f_{\text{parity}} + 0.25 f_{\text{safety}} + 0.20 f_{\text{synergy}}$.

#### 7.6 Transaction State Machine & Atomic Database Settlement (FIGS. 6 & 7)
Referring to **FIGS. 6 & 7**, when a transaction configuration is selected for settlement:
1. The server processor 110 opens a transactional database context.
2. Participant account credit debits and credits are evaluated against a credit conservation invariant: $\sum \text{Debits} = \sum \text{Credits}$.
3. Corresponding append-only settlement records are appended to transaction ledger 170 and participant account balances are updated.
4. If any leg completion confirmation or database operation fails, the transactional context executes an immediate **ROLLBACK**, aborting all state modifications such that no ledger record or corresponding account-state update is committed.

#### 7.7 Example Implementation (Best Method Embodiment)
In an example implementation, graph data store 130 is implemented using a database storing participant identifiers and directed exchange relationships. Processor 110 retrieves candidate graph relationships and maintains a traversal state comprising the originating participant, current participant, traversal depth, and accumulated candidate parameters.

Valuation state store 140 maintains valuation parameters and persistent feedback values indexed by transaction attribute and participant identifier. Spatial-temporal data store 150 maintains geographic coordinates and availability intervals.

During candidate generation, graph compatibility is evaluated before settlement-obligation dispersion. Candidate configurations satisfying the dispersion threshold $\epsilon$ are subsequently evaluated using spatial-temporal parameters and multi-dimensional candidate-state processing.

Transaction state store 160 maintains the transaction lifecycle state. Upon selection of a candidate configuration, account-state modifications and corresponding ledger records in transaction ledger 170 are executed within a database transaction context. A successful transaction commits the modifications, whereas a failure causes the transaction context to abort.

Following completion, observed transaction duration is stored and compared with a corresponding predicted duration to generate a prediction-error value $Q_{\text{error}}$. The resulting feedback state $E_{t+1}$ is persisted in valuation state store 140 and retrieved during subsequent valuation processing.

#### 7.8 Algorithmic Implementation Pseudocode Specifications

##### Subsystem Pseudocode 1: Recursive N-Party DFS Discovery over Skill-Exchange Graph
```text
ALGORITHM: RecursiveNPartyDFS
INPUT: CurrentUser, AllUsersList, MaxCycleLength (default = 5)
OUTPUT: RankedCircularTradeCyclesArray

BEGIN
    CyclesArray <- EMPTY_ARRAY()
    StartId <- CurrentUser.id

    FUNCTION SEARCH_DFS(currentNode, currentPath, legsSoFar):
        IF LENGTH(currentPath) >= 3 THEN
            ClosingMatch <- FIND_BEST_MATCH(currentNode.skillsOffered, CurrentUser.skillsWanted)
            IF ClosingMatch IS NOT NULL THEN
                FullLegs <- APPEND(legsSoFar, Leg(currentNode, CurrentUser, ClosingMatch))
                BottleneckScore <- MIN(FullLegs.scores)
                APPEND Cycle(FullLegs, BottleneckScore) TO CyclesArray
            END IF
        END IF

        IF LENGTH(currentPath) >= MaxCycleLength THEN RETURN

        FOR EACH candidate IN AllUsersList DO
            IF candidate.id IN currentPath OR candidate.id == StartId THEN CONTINUE
            NextMatch <- FIND_BEST_MATCH(currentNode.skillsOffered, candidate.skillsWanted)
            IF NextMatch IS NOT NULL THEN
                SEARCH_DFS(candidate, APPEND(currentPath, candidate), APPEND(legsSoFar, Leg(currentNode, candidate, NextMatch)))
            END IF
        END FOR
    END FUNCTION

    SEARCH_DFS(CurrentUser, [CurrentUser], [])
    SORT CyclesArray BY BottleneckScore DESCENDING
    RETURN CyclesArray
END
```

##### Subsystem Pseudocode 2: Multi-Feature Spatial Risk Evaluator
```text
ALGORITHM: MultiFeatureSpatialRiskEvaluator
INPUT: UserA_Lat, UserA_Lng, UserB_Lat, UserB_Lng, RadiusMeters
OUTPUT: RankedEligibleSafeVenuesArray

BEGIN
    CenterLat <- (UserA_Lat + UserB_Lat) / 2
    CenterLng <- (UserA_Lng + UserB_Lng) / 2

    RawVenues <- QUERY_SPATIAL_INFRASTRUCTURE(CenterLat, CenterLng, RadiusMeters)
    EvaluatedSpots <- EMPTY_ARRAY()

    FOR EACH venue IN RawVenues DO
        DistFromMidpoint <- HAVERSINE_KM(CenterLat, CenterLng, venue.lat, venue.lng)
        
        SafetyScore <- 70.0 // Baseline
        IF venue.type CONTAINS "library" THEN SafetyScore <- SafetyScore + 22.0
        ELSE IF venue.type CONTAINS "community" THEN SafetyScore <- SafetyScore + 18.0
        ELSE IF venue.type CONTAINS "cafe" THEN SafetyScore <- SafetyScore + 14.0

        IF venue.hasVerifiedGPS THEN SafetyScore <- SafetyScore + 5.0
        
        DistancePenalty <- MIN(15.0, DistFromMidpoint * 1.5)
        SafetyScore <- CLAMP(SafetyScore - DistancePenalty, 0.0, 100.0)

        IF SafetyScore >= 75.0 THEN
            APPEND VenueWithRiskScore(venue, SafetyScore, DistFromMidpoint) TO EvaluatedSpots
        END IF
    END FOR

    SORT EvaluatedSpots BY SafetyScore DESCENDING
    RETURN EvaluatedSpots
END
```

##### Subsystem Pseudocode 3: Closed-Loop Adaptive Valuation & Persistent Prediction-Error Control Loop Engine
```text
ALGORITHM: ClosedLoopValuationAndPredictionErrorEngine
INPUT: Skill_A, Provider_A, OutcomeStats_A, Skill_B, Provider_B, OutcomeStats_B, HPredicted, HActual, Database DB
OUTPUT: BoundedParityRatio, TimeCreditDelta, UpdatedFeedbackFactor_E

BEGIN
    // Step 1: Intrinsic Complexity C(S)
    NormTitle_A <- REGEX_STRIP(Skill_A.title, NOISE_PATTERN)
    BaseComp_A <- TAXONOMY_LOOKUP(NormTitle_A) + KEYWORD_BOOSTS(NormTitle_A)

    NormTitle_B <- REGEX_STRIP(Skill_B.title, NOISE_PATTERN)
    BaseComp_B <- TAXONOMY_LOOKUP(NormTitle_B) + KEYWORD_BOOSTS(NormTitle_B)

    // Step 2: Provider Trust Multiplier M(P)
    Mult_A <- CLAMP(1.0 + 0.10 * (Provider_A.rating - 3.5) + 0.01 * MIN(Provider_A.trades, 20) + (Provider_A.isVerified ? 0.20 : 0), 0.75, 1.75)
    Mult_B <- CLAMP(1.0 + 0.10 * (Provider_B.rating - 3.5) + 0.01 * MIN(Provider_B.trades, 20) + (Provider_B.isVerified ? 0.20 : 0), 0.75, 1.75)

    // Step 3: Dynamic Localized Market Scarcity Index Ω(S, D, t, L)
    Scarcity_A <- CLAMP(DB_COUNT("skillsWanted", NormTitle_A) / MAX(1, DB_COUNT("skillsOffered", NormTitle_A)), 0.60, 2.20)
    Scarcity_B <- CLAMP(DB_COUNT("skillsWanted", NormTitle_B) / MAX(1, DB_COUNT("skillsOffered", NormTitle_B)), 0.60, 2.20)

    // Step 4: Persistent Prediction Error Q_error Feedback Update (E_t -> E_{t+1})
    IF HPredicted IS NOT NULL AND HActual IS NOT NULL THEN
        Q_error <- ABS(HPredicted - HActual) / MAX(HPredicted, 0.10)
    ELSE
        Q_error <- 0.0
    END IF

    Feedback_A <- CLAMP(OutcomeStats_A.E_t + (OutcomeStats_A.completionRate >= 0.90 ? 0.06 : -0.15) - (OutcomeStats_A.disputeRate * 0.5) - (Q_error * 0.10), 0.70, 1.30)
    Feedback_B <- CLAMP(OutcomeStats_B.E_t + (OutcomeStats_B.completionRate >= 0.90 ? 0.06 : -0.15) - (OutcomeStats_B.disputeRate * 0.5) - (Q_error * 0.10), 0.70, 1.30)

    // Step 5: Composite Valuation & Bounded Parity
    Valuation_A <- BaseComp_A * Mult_A * Scarcity_A * Feedback_A
    Valuation_B <- BaseComp_B * Mult_B * Scarcity_B * Feedback_B

    RawRatio <- Valuation_A / Valuation_B
    BoundedParityRatio <- CLAMP(RawRatio, 0.50, 3.00)
    TimeCreditDelta <- (0.75 * Valuation_A) - (0.75 * Valuation_B)

    RETURN BoundedParityRatio, TimeCreditDelta, Feedback_A
END
```

##### Subsystem Pseudocode 4: Non-Telescoping Cycle Settlement-Obligation Dispersion Constraint Engine
```text
ALGORITHM: NonTelescopingCycleSettlementObligationDispersionEngine
INPUT: CycleLegsArray, EpsilonTolerance (default = 3.50), Database DB
OUTPUT: NetCycleCreditDelta, IsCycleFeasible, LegEvaluationsArray

BEGIN
    N <- LENGTH(CycleLegsArray)
    LegEvaluationsArray <- EMPTY_ARRAY()
    TotalCycleObligation <- 0.0

    // Step 1: Individual Settlement Obligations O_i = q_i * V_i
    FOR i FROM 0 TO N - 1 DO
        Leg <- CycleLegsArray[i]
        Duration_i <- Leg.durationHours != NULL ? Leg.durationHours : 1.0
        Eval_i <- EVALUATE_SKILL_VALUATION(Leg.skill, Leg.fromUser, DB)
        Obligation_i <- Duration_i * Eval_i.hourlyCreditValue
        TotalCycleObligation <- TotalCycleObligation + Obligation_i
        APPEND LegEval(Leg.fromUser, Leg.toUser, Leg.skill, Duration_i, Eval_i.hourlyCreditValue, Obligation_i) TO LegEvaluationsArray
    END FOR

    // Step 2: Mean Cycle Settlement Baseline O_bar = (1/N) * Σ O_i
    O_bar <- TotalCycleObligation / N

    // Step 3: Non-Telescoping Dispersion Δ_cycle = Σ |O_i - O_bar|
    NetCycleCreditDelta <- 0.0
    FOR EACH LegEval IN LegEvaluationsArray DO
        LegEval.deviation <- ABS(LegEval.Obligation_i - O_bar)
        NetCycleCreditDelta <- NetCycleCreditDelta + LegEval.deviation
    END FOR

    IsCycleFeasible <- NetCycleCreditDelta <= EpsilonTolerance

    RETURN NetCycleCreditDelta, O_bar, IsCycleFeasible, LegEvaluationsArray
END
```

##### Subsystem Pseudocode 5: Two-Stage Multi-Objective Pareto Global Optimizer
```text
ALGORITHM: TwoStageMasterParetoOptimizer
INPUT: CurrentUser, AllUsers, Database DB
OUTPUT: RankedParetoFrontierArray

BEGIN
    RawCandidates <- GET_RECIPROCAL_MATCHES(CurrentUser, AllUsers) + GET_MULTI_PARTY_CYCLES(CurrentUser, AllUsers)
    EvaluatedCandidates <- EMPTY_ARRAY()

    FOR EACH candidate IN RawCandidates DO
        IF candidate IS MULTI_PARTY_CYCLE THEN
            ConstraintEval <- EVALUATE_CYCLE_VALUATION_BALANCE_CONSTRAINT(candidate.legs, DB)
            IF NOT ConstraintEval.isCycleFeasible THEN CONTINUE // Filter out valuation-imbalanced cycles
        END IF

        MatchConfScore <- COMPUTE_COHERENCE(candidate.youOffer, candidate.theyOffer) * 100
        ParityEval <- EVALUATE_CLOSED_LOOP_VALUATION(candidate.youOffer, candidate.theyOffer, DB)
        ValuationParityScore <- CLAMP(100 - ABS(ParityEval.boundedRatio - 1.0) * 30, 40, 100)

        SafeZones <- QUERY_SPATIAL_SAFE_ZONES(candidate.midpointLat, candidate.midpointLng, DB)
        SpatialSafetyScore <- SafeZones.length > 0 ? SafeZones[0].safetyScore : 85

        OverlapScore <- COMPUTE_SPATIOTEMPORAL_OVERLAP(CurrentUser.schedule, candidate.matchedUser.schedule)
        SynergyHarmonyScore <- (0.50 * MatchConfScore) + (0.50 * OverlapScore * 100)

        // Stage 2 Scalar Preference Decision Score S(x)
        MasterScore <- (0.30 * MatchConfScore) + (0.25 * ValuationParityScore) + 
                       (0.25 * SpatialSafetyScore) + (0.20 * SynergyHarmonyScore)

        APPEND CandidateWithVector(candidate, MatchConfScore, ValuationParityScore, SpatialSafetyScore, SynergyHarmonyScore, MasterScore) TO EvaluatedCandidates
    END FOR

    // Stage 1: Filter Non-Dominated Pareto Frontier P
    ParetoFrontier <- EMPTY_ARRAY()

    FOR EACH candA IN EvaluatedCandidates DO
        IsDominated <- FALSE
        FOR EACH candB IN EvaluatedCandidates DO
            IF PARETO_DOMINATES(candB, candA) THEN
                IsDominated <- TRUE
                BREAK
            END IF
        END FOR

        IF NOT IsDominated THEN
            APPEND candA TO ParetoFrontier
        END IF
    END FOR

    // Stage 2: Rank Non-Dominated Set P by Scalar Preference Decision Score S(x)
    SORT ParetoFrontier BY MasterScore DESCENDING
    RETURN ParetoFrontier
END
```

---

### 8. COMPUTATIONAL PERFORMANCE AND TECHNICAL ADVANCEMENT
In an implementation of the invention, candidate graph paths are subjected to compatibility and settlement-obligation dispersion constraints before subsequent multi-objective evaluation. The sequential application of the graph-feasibility and settlement-obligation constraints reduces the candidate state space presented to subsequent processing, while the transactional execution context prevents partial persistence of the coordinated settlement modifications.

The persistent feedback mechanism causes transaction outcome duration error data from a completed transaction to affect a subsequent valuation-state computation, thereby providing state-dependent adaptation across successive transaction executions.

---

### 9. INDUSTRIAL APPLICABILITY
The present invention has industrial applicability in computer-based transaction processing systems, distributed database systems, resource allocation systems, electronic exchange platforms and networked computing infrastructure requiring graph-based candidate-state processing and coordinated persistent transaction-state management.

---

### 10. CLAIMS

**WE CLAIM:**

1. **A computer-implemented transaction-control system comprising:**
   - a processor 110;
   - a memory 120 storing executable instructions;
   - a graph data store 130 configured to maintain a directed graph representing relationships between a plurality of transaction participants;
   - a valuation state store 140 configured to persist valuation parameters and feedback states associated with transaction attributes and participant identifiers;
   - a spatial-temporal data store 150 configured to maintain spatial and temporal constraint data associated with candidate transaction configurations;
   - a transaction state store 160 configured to maintain transaction states for multi-party transaction configurations; and
   - an append-only transaction ledger 170 configured to store committed settlement records;
   - wherein the processor 110, upon execution of the executable instructions, is configured to:
     - **(a)** construct directed graph paths from the graph data store 130 and identify bounded-length circular transaction configurations;
     - **(b)** retrieve valuation state from the valuation state store 140 and calculate, for respective transaction legs, settlement-obligation values;
     - **(c)** calculate an aggregate settlement-obligation dispersion value for a candidate circular transaction configuration and exclude the candidate configuration from subsequent candidate-state processing when the dispersion value exceeds a stored threshold;
     - **(d)** generate, for remaining candidate configurations, a candidate state comprising at least graph compatibility, valuation parity, spatial feasibility and temporal alignment parameters;
     - **(e)** determine a non-dominated subset of the candidate states using vector dominance processing and rank candidate states in the non-dominated subset using a stored preference function;
     - **(f)** transition a selected candidate configuration through a plurality of transaction states including at least a proposed state, a validated state and a committed state;
     - **(g)** execute coordinated modifications to participant account state and corresponding settlement records within a database transaction context; and
     - **(h)** abort the database transaction context when a required settlement operation fails such that the corresponding account-state and settlement record modifications are not committed;
     - wherein, following completion of a transaction configuration, the processor 110 generates a prediction-error value from predicted and observed transaction duration and updates the persistent feedback state in the valuation state store 140, the updated persistent feedback state being retrievable during processing of a subsequent transaction configuration.

---

2. **A computer-implemented method comprising:**
   - receiving exchange offer and demand records;
   - constructing a directed exchange graph from the records in a graph data store 130;
   - traversing the graph subject to a configurable cycle-length limit;
   - generating candidate circular exchange configurations;
   - retrieving persistent valuation state associated with candidate exchange legs from a valuation state store 140;
   - calculating settlement obligations for the exchange legs;
   - calculating an aggregate settlement-obligation dispersion value;
   - discarding candidate configurations having a dispersion value exceeding a stored threshold;
   - generating spatial and temporal feasibility parameters for remaining candidate configurations;
   - generating a multi-dimensional candidate state for each remaining configuration;
   - determining a non-dominated candidate subset;
   - ranking the non-dominated candidate subset;
   - creating a transaction state for a selected candidate configuration in a transaction state store 160;
   - executing account-state and ledger modifications within a transactional database context;
   - committing the transactional database context when required settlement conditions are satisfied;
   - rolling back the transactional database context when a required settlement condition fails; and
   - updating persistent valuation feedback state in the valuation state store 140 using an observed transaction outcome.

---

3. **A non-transitory computer-readable medium storing instructions that, when executed by a processor, cause the processor to perform operations comprising:**
   - constructing a directed exchange graph in a graph data store 130;
   - discovering candidate circular exchange configurations over the exchange graph;
   - retrieving persistent valuation state from a valuation state store 140;
   - calculating leg settlement obligations and an aggregate settlement-obligation dispersion value;
   - discarding candidate configurations having a dispersion value exceeding a stored threshold;
   - generating spatial and temporal feasibility parameters for remaining candidate configurations;
   - determining a non-dominated candidate subset in a first stage and ranking the subset in a second stage;
   - executing account-state and ledger modifications within a transactional database context;
   - committing the transaction context when settlement conditions succeed and rolling back when settlement conditions fail; and
   - storing an updated persistent feedback state in the valuation state store 140 based on an observed transaction outcome.

---

4. **The system of claim 1, wherein the valuation state comprises a composite valuation score generated from an exchange-attribute complexity parameter, a participant-associated parameter, a localized demand-to-supply parameter, and a persistent feedback parameter.**

5. **The system of claim 1, wherein the persistent feedback state comprises a stored state value associated with a transaction attribute and a participant identifier, and wherein the processor updates the stored state value after completion of a transaction based on a normalized difference between a predicted transaction duration and an observed transaction duration and retrieves the updated stored state value during valuation of a subsequent exchange configuration.**

6. **The system of claim 1, wherein graph traversal comprises recursive depth-first traversal of the exchange graph, wherein a candidate path is terminated when a configurable maximum cycle depth $N_{\max}$ is reached or an exchange-edge compatibility condition fails, and wherein a closed path is admitted for subsequent processing only when a closing exchange edge connects a terminal participant node to an originating participant node.**

7. **The system of claim 1, wherein candidate exchange states are successively reduced by applying, in sequence, graph-cycle feasibility, settlement-obligation dispersion, spatial feasibility, temporal feasibility and Pareto dominance constraints before deterministic preference ranking is performed.**

8. **The system of claim 1, wherein the multi-dimensional candidate state vector comprises exchange match compatibility, valuation parity, spatial venue feasibility, and spatio-temporal schedule alignment parameters.**

9. **The system of claim 1, wherein determining candidate-state eligibility of a circular transaction configuration calculates, for each exchange leg $i$, a settlement obligation $O_i = q_i \cdot V_i$, calculates a mean cycle baseline $\bar{O} = \frac{1}{N} \sum O_i$, and calculates an aggregate settlement-obligation dispersion value $\Delta_{\text{cycle}} = \sum_{i=1}^N |O_i - \bar{O}|$, wherein the processor excludes the exchange path from subsequent candidate-state optimization when $\Delta_{\text{cycle}}$ exceeds a stored threshold $\epsilon$.**

10. **The system of claim 1, wherein the spatial-temporal data store provides geographic coordinates of candidate meeting locations and the processor calculates a spatial venue feasibility score using geographic distance decay and stored venue environmental infrastructure attributes.**

11. **The system of claim 1, wherein spatio-temporal alignment vector evaluation calculates time-slot intersection vectors combined with exponential spatial distance decay functions across participant locations.**

12. **The system of claim 1, wherein determining the non-dominated candidate subset identifies candidate trade configurations for which no alternative trade configuration yields an equal or superior score across all candidate state vector dimensions while being strictly superior in at least one dimension.**

13. **The system of claim 1, wherein ranking the non-dominated candidate subset evaluates a scalar decision preference score combining weighted match compatibility, valuation parity, spatial venue feasibility, and spatio-temporal schedule alignment parameters.**

14. **The system of claim 1, wherein the transaction state engine executes the settlement of a multi-party exchange configuration within a single atomic database transaction context such that corresponding participant account-state updates and settlement-ledger records are committed as one transaction or are collectively aborted.**

15. **The system of claim 1, wherein the transaction context maintains a pre-settlement transaction state and, when a required completion confirmation or settlement validation condition fails before commit, the processor invokes a transaction-abort operation that prevents visibility of the corresponding account-state and ledger modifications as committed transaction state.**

---

### 11. ABSTRACT
A computer-implemented transaction-control system processes multi-party transaction configurations using a directed transaction graph, persistent valuation state, spatial-temporal constraint data, transaction-state management and an append-only settlement ledger. A processor constructs bounded circular transaction paths and applies graph compatibility and settlement-obligation dispersion constraints to prune candidate transaction states before multi-objective processing. Remaining candidate states are evaluated using valuation parity, spatial feasibility, temporal alignment and graph compatibility, followed by non-dominated candidate filtering and deterministic ranking. A selected transaction configuration is processed through transaction states and corresponding account-state and ledger modifications are executed within a database transaction context. Failure of a required settlement operation causes the transaction context to be aborted. A persistent feedback state is updated using a normalized prediction error derived from predicted and observed transaction duration and is subsequently used during valuation processing of later transaction configurations.
