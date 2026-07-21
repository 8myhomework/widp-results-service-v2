# WIDP Foundation Knowledge

## 1. What WIDP Is

WIDP stands for **Worley’s Identity Discovery Profile**. It is a temperament-based assessment system created by Dr. John Wayne Worley to help individuals understand their underlying emotional needs, desires, motivations, and interpersonal patterns.

WIDP is based on the principle that **Temperament** is different from personality, character, and observable behavior.

Within the WIDP framework:

* **Temperament** is the person’s innate, stable emotional design.
* **Character** is shaped by upbringing, culture, environment, values, and life experiences.
* **Personality** is the presentation or “mask” a person uses in a particular situation.
* **Behavior** is the visible expression of Temperament, character, personality, choices, and circumstances.

WIDP is intended to look beneath observable behavior and identify the needs and desires that may be motivating that behavior. The system is not intended to measure intelligence, diagnose mental illness, or replace clinical diagnosis.

The central product concept is:

> WIDP attempts to identify the real person behind the behavioral or personality mask.

The WIDP book describes the assessment as a 60-item questionnaire that can usually be completed in approximately 7–10 minutes. The result is a multidimensional temperament profile rather than a single personality label.

---

## 2. The Five WIDP Temperaments

WIDP uses five canonical temperament types:

1. **Choleric**
2. **Sanguine**
3. **Introverted Sanguine**
4. **Phlegmatic**
5. **Melancholy**

These names and spellings should be used consistently throughout the codebase, database, API, user interface, documentation, and generated reports.

A person is not necessarily assigned one temperament for their entire profile. They may have a different temperament, or a blend of temperaments, in each behavioral area.

### Choleric

The Choleric temperament is generally associated with independence, decisiveness, leadership, control, goal orientation, productivity, and rapid processing of information.

A Choleric pattern may indicate a strong need to direct circumstances, make decisions, achieve results, and retain personal autonomy.

### Sanguine

The Sanguine temperament is generally associated with social interaction, enthusiasm, communication, emotional expression, recognition, approval, and people-oriented activity.

A Sanguine pattern may indicate a strong need for attention, interaction, affection, inclusion, and positive feedback.

### Introverted Sanguine

The Introverted Sanguine temperament is distinct from the Sanguine temperament.

An Introverted Sanguine may appear quiet, reserved, passive, or socially withdrawn while internally desiring inclusion, recognition, affection, interaction, and acceptance. The person may respond warmly when others initiate contact but may have difficulty initiating it independently.

This can create an important WIDP pattern: the person’s demonstrated behavior may appear introverted while their desired response from others is more extroverted.

### Phlegmatic

The Phlegmatic temperament is generally associated with calmness, moderation, stability, diplomacy, practicality, predictability, conservation of energy, and conflict avoidance.

A Phlegmatic pattern may indicate a preference for balanced involvement, shared responsibility, peaceful environments, structured routines, and limited pressure.

### Melancholy

The Melancholy temperament is generally associated with analytical thinking, privacy, intellectual depth, precision, sensitivity, discipline, perfectionism, and careful decision-making.

A Melancholy pattern may indicate strong needs for space, competence, accuracy, trust, privacy, order, and protection from criticism or rejection.

---

## 3. Temperament Blends

WIDP supports both pure temperament classifications and valid temperament blends.

Examples include:

* Choleric–Phlegmatic
* Phlegmatic–Choleric
* Melancholy–Phlegmatic
* Phlegmatic–Introverted Sanguine
* Sanguine–Phlegmatic

Order may be significant. A Choleric–Phlegmatic result should not automatically be assumed to mean exactly the same thing as a Phlegmatic–Choleric result.

The software should therefore treat temperament results as structured domain values, not arbitrary display strings.

Recommended internal representation:

```ts
type Temperament =
  | "Choleric"
  | "Sanguine"
  | "Introverted Sanguine"
  | "Phlegmatic"
  | "Melancholy";

type TemperamentResult = {
  primary: Temperament;
  secondary?: Temperament;
  isBlend: boolean;
};
```

Do not normalize Introverted Sanguine into Sanguine. It is a separate canonical temperament.

---

## 4. The Three Behavioral Areas

WIDP evaluates temperament independently across three behavioral areas:

1. **Social**
2. **Leadership**
3. **Relationship**

Each area answers a different class of questions about the individual.

### Social Area

The Social Area concerns general interaction with the outside world.

It includes patterns related to:

* Casual friendships
* Social participation
* Workplace interaction
* Career associations
* Group involvement
* Communication
* General cognitive or information-processing tendencies
* The amount and type of social contact a person needs

The Social profile should primarily be interpreted in the context of casual, public, career, and group interactions. It should not be used as a substitute for the Relationship profile when evaluating emotional intimacy.

### Leadership Area

The Leadership Area concerns decision-making, responsibility, independence, direction, influence, control, achievement, and recognition.

It includes patterns related to:

* Whether the individual naturally leads or follows
* How much responsibility the person wants to assume
* How independently the person makes decisions
* How much control the person directs toward others
* How much direction the person wants or accepts from others
* Achievement needs
* Recognition needs
* Leadership and work-style tendencies

The Leadership profile should not normally be interpreted in isolation.

Leadership combined with Social can help explain career and workplace functioning.

Leadership combined with Relationship can help explain independence, dependence, authority, and decision-making in close relationships. Existing WIDP report content explicitly instructs that the Leadership area should be interpreted with either the Social or Relationship area.

### Relationship Area

The Relationship Area concerns emotionally close, one-to-one relationships.

It includes patterns related to:

* Emotional closeness or distance
* Giving and receiving affection
* Trust
* Emotional expression
* Love and approval needs
* Intimacy
* Commitment
* Dependence and independence in close relationships
* Rejection and acceptance sensitivity

The Relationship profile is not simply another measurement of sociability. A person may appear highly social but desire very few emotionally close relationships, or may appear socially reserved while strongly desiring affection and emotional connection.

---

## 5. Demonstrated and Desired Regions

Each of the three behavioral areas is divided into two regions:

* **Demonstrated**, abbreviated `DEM`
* **Desired**, abbreviated `DES`

This distinction is one of the most important concepts in the WIDP model.

### Demonstrated Region

Demonstrated describes what the individual naturally directs toward other people.

Examples:

* How much social interaction the individual initiates
* How much leadership or control the individual exerts
* How much affection or emotional connection the individual expresses

A useful plain-language definition is:

> Demonstrated is behavior or emotional energy directed toward others.

### Desired Region

Desired describes what the individual wants, needs, permits, or expects from other people.

Examples:

* How much social interaction the individual wants others to initiate
* How much leadership or direction the individual accepts or desires
* How much affection, approval, or emotional closeness the individual wants to receive

A useful plain-language definition is:

> Desired is behavior or emotional energy wanted from others.

### The Six Core Score Positions

Because every area has both a Demonstrated and Desired region, a complete WIDP assessment produces six primary behavioral measurements:

1. Social Demonstrated
2. Social Desired
3. Leadership Demonstrated
4. Leadership Desired
5. Relationship Demonstrated
6. Relationship Desired

Recommended representation:

```ts
type BehaviorArea = "S" | "L" | "R";
type Region = "DEM" | "DES";

type AreaScores = {
  demonstrated: number;
  desired: number;
};

type AssessmentScores = {
  social: AreaScores;
  leadership: AreaScores;
  relationship: AreaScores;
};
```

The Demonstrated and Desired distinction allows the system to represent patterns that would be missed by a single behavioral score.

For example, an individual may demonstrate very little social initiation but strongly desire others to include and engage them. This pattern is especially important when interpreting Introverted Sanguine results.

---

## 6. The Assessment Question Model

The canonical WIDP assessment uses a **6-point scale**, with every response being an integer from `1` through `6`.

Every assessment question should use the following conceptual schema:

```ts
type AssessmentQuestion = {
  id: string;
  question: string;
  type: "select";
  options: [1, 2, 3, 4, 5, 6];
  behaviorArea: "S" | "L" | "R";
  region: "DEM" | "DES";
};
```

Canonical rules:

* `type` is always `"select"`.
* Valid answer values are only `1`, `2`, `3`, `4`, `5`, and `6`.
* Every question belongs to exactly one behavioral area.
* Every question belongs to exactly one region.
* `S` means Social.
* `L` means Leadership.
* `R` means Relationship.
* `DEM` means Demonstrated.
* `DES` means Desired.

The client application should validate responses before submission, but the API must also enforce the same constraints server-side.

Example validation:

```ts
function isValidAssessmentAnswer(value: unknown): value is number {
  return Number.isInteger(value) && Number(value) >= 1 && Number(value) <= 6;
}
```

The user should not be shown temperament conclusions while answering the questions, because that may influence later responses.

---

## 7. General Assessment Workflow

At a high level, the WIDP assessment process works as follows:

1. An assessment instance is created.
2. The assessment is associated with a participant or client.
3. The correct questionnaire variant is selected.
4. The participant answers all questions using the 1–6 scale.
5. Responses are submitted to the scoring service.
6. Responses are grouped and calculated according to behavioral area and region.
7. Six primary scores are produced.
8. The scoring model maps each score pair to a temperament or temperament blend.
9. Profile content is selected for each area.
10. A complete result is assembled.
11. The result can be viewed, printed, exported, or shared.

A conceptual flow is:

```text
Questionnaire
    ↓
Validated 1–6 responses
    ↓
Scoring by area and region
    ↓
Social DEM/DES
Leadership DEM/DES
Relationship DEM/DES
    ↓
Temperament and blend classification
    ↓
Profile content selection
    ↓
Class A or Class C report
    ↓
View, print, PDF, export, or send
```

---

## 8. Questionnaire Variants

The broader WIDP system may support different questionnaire and content variants, including:

* Adult
* Youth
* English
* Spanish
* Portuguese
* Additional languages in future versions
* Gender-specific report language where required by legacy profile content

The questionnaire definition, scoring logic, and profile content should remain separate concerns.

Recommended separation:

```text
Assessment Definition
- question text
- answer options
- language
- age group
- behavioral metadata

Assessment Submission
- participant
- answers
- timestamps
- assessment status

Scoring Engine
- score calculation
- temperament classification
- blend classification

Profile Content
- language
- age group
- report class
- behavioral area
- temperament code
- narrative sections
```

Avoid embedding scoring rules directly into UI components.

---

## 9. Class A and Class C Profiles

The WIDP platform supports at least two report views:

* **Class A**
* **Class C**

Both are generated from the same underlying assessment result, but they provide different levels or styles of report content.

Based on the existing report assets:

* Class A contains detailed narrative profile sections.
* Class C commonly includes the detailed narrative plus summarized key characteristics, probable strengths, and potential weaknesses.

The exact content should remain controlled by the official WIDP profile assets and business rules. The UI should treat Class A and Class C as alternative presentations of the same assessment result, not as separately scored assessments.

Recommended model:

```ts
type ProfileClass = "A" | "C";

type ProfileRequest = {
  assessmentId: string;
  profileClass: ProfileClass;
  sections?: Array<"overview" | "social" | "leadership" | "relationship">;
};
```

Authorized associates and consultants should be able to switch between Class A and Class C when their permissions allow it.

Existing WIDP materials state that Associates, Affiliates, and Affiliate Managers may have access to both Class A and Class C profiles.

---

## 10. Result Content Structure

A generated profile may include sections such as:

* Needs and Desires
* Criteria for Relationships
* Perception of Self
* Perception by Others
* Perception of Others
* Intellectual Orientation
* Emotional Orientation
* Work Orientation
* Motivation
* Rejection/Acceptance Profile
* Probable Strengths
* Potential Weaknesses

Not every report class or behavioral area necessarily uses every section.

Profile content should be stored as structured content whenever possible instead of one large HTML string.

Preferred shape:

```ts
type ProfileSection = {
  key:
    | "needsAndDesires"
    | "criteriaForRelationships"
    | "perceptionOfSelf"
    | "perceptionByOthers"
    | "perceptionOfOthers"
    | "intellectualOrientation"
    | "emotionalOrientation"
    | "workOrientation"
    | "motivation"
    | "rejectionAcceptance"
    | "probableStrengths"
    | "potentialWeaknesses";
  title: string;
  content: string;
};

type AreaProfile = {
  area: "Social" | "Leadership" | "Relationship";
  temperament: TemperamentResult;
  sections: ProfileSection[];
};
```

The current WIDP Cloud API is intended to return structured JSON containing the six assessment scores and profile content. The architecture should remain decoupled from the presentation layer so the same result can be rendered in a web page, PDF, email, embedded integration, or translated interface.

Legacy HTML-formatted content may still exist for backward compatibility, but new application logic should avoid depending on HTML as the primary domain model.

---

## 11. Interpreting the Complete Profile

A WIDP result should be interpreted as a system of related measurements, not as three isolated labels.

Example:

```text
Social: Melancholy
Leadership: Choleric–Phlegmatic
Relationship: Introverted Sanguine
```

This could describe someone who:

* Is selective, private, or analytical in general social situations
* Is decisive and independent while retaining some preference for moderation or structure in leadership
* Appears reserved in close relationships but strongly desires inclusion, affection, reassurance, or initiation from others

The software should not flatten this into a statement such as “This person is a Melancholy.”

A more accurate statement is:

> This person has a Melancholy Social pattern, a Choleric–Phlegmatic Leadership pattern, and an Introverted Sanguine Relationship pattern.

---

## 12. Score Differences and Internal Tension

Differences between Demonstrated and Desired scores are meaningful.

A person may:

* Demonstrate more than they desire to receive
* Desire more than they demonstrate
* Demonstrate and desire similar levels
* Have sharply different needs across Social, Leadership, and Relationship

These differences may help identify:

* Unspoken needs
* Interpersonal misunderstandings
* Areas of stress
* Potential conflict
* Energy imbalance
* Dependency or independence tension
* Differences between outward appearance and inward desire

The system should preserve the raw and calculated score values even after assigning temperament labels. Do not store only the final temperament name.

Recommended result structure:

```ts
type BehavioralResult = {
  area: "S" | "L" | "R";
  demonstratedScore: number;
  desiredScore: number;
  primaryTemperament: Temperament;
  secondaryTemperament?: Temperament;
  classificationCode: string;
};
```

---

## 13. Important Product and UX Principles

### Do not present results as good or bad

WIDP numbers and temperaments are not intended to represent moral value, success, failure, or personal worth.

The UI should avoid:

* “Good score”
* “Bad score”
* “Best temperament”
* “Worst temperament”
* “Passed”
* “Failed”
* Ranking one temperament above another

Use language such as:

* Preference
* Need
* Desire
* Pattern
* Tendency
* Strength
* Potential challenge
* Demonstrated level
* Desired level

### Preserve nuance

Avoid reducing WIDP to a short personality quiz or a single colored badge.

The value of WIDP comes from:

* Three behavioral areas
* Two regions per area
* Temperament types and blends
* Differences between outward demonstration and inward desire
* Detailed interpretive content

### Separate assessment data from identity data

Assessment responses and results may contain sensitive personal information. Access should be permission-based and auditable.

### Do not silently recalculate historical results

If the algorithm or profile content changes, preserve:

* The algorithm version used
* The questionnaire version used
* The profile-content version used
* The date of scoring
* The language and age-group variant

Example:

```ts
type AssessmentVersionInfo = {
  questionnaireVersion: string;
  scoringVersion: string;
  contentVersion: string;
  scoredAt: string;
};
```

### Make report generation reproducible

A historical assessment should be capable of regenerating the same report unless the user explicitly chooses to upgrade it to a newer content version.

---

## 14. WIDP User Roles

The business platform includes several professional roles.

### Public User

A public user may:

* Learn about WIDP
* Purchase an individual assessment
* Select available language or age-group options
* Complete an assessment
* Receive or access their result
* Find an Associate or Affiliate
* Request consultation

### Associate

A WIDP Associate may generally:

* Access the professional portal
* Purchase profiles
* Create and manage clients
* Distribute assessments
* Administer questionnaires
* Interpret results
* View Class A and Class C profiles
* Print, export, send, or download results
* Maintain a client database
* Access approved training resources

The historical WIDP guidelines describe Associates as qualified users who can purchase web access, administer questionnaires, interpret profiles, and build their own client database.

### Affiliate

A WIDP Affiliate may generally perform Associate functions and may also:

* Conduct approved informational presentations
* Recruit or support Associates according to business rules
* Purchase profiles at approved or negotiated rates
* Manage clients and assessment inventory
* Participate in commission relationships

### Affiliate Manager

An Affiliate Manager may generally:

* Perform Associate and Affiliate functions
* Bring in Affiliates
* Train or certify others when authorized
* Conduct approved seminars
* Manage permitted commission relationships
* Retain eligible seminar fees
* Receive commissions on qualifying downstream profile sales

The business hierarchy must be capped to avoid an MLM-style structure. The intended model is limited and controlled rather than an unlimited recruitment tree.

---

## 15. Assessment Inventory and Distribution

Professional users may purchase assessments in bulk.

The system should support:

* Assessment credits or profile inventory
* Bundles
* Remaining balance
* Purchase history
* Allocation history
* Client assignment
* Email invitation codes
* Redeemed, expired, canceled, and unused states
* Language and age-group selection
* Public pricing versus professional pricing
* Negotiated Affiliate pricing where authorized

A professional workflow may look like:

```text
Associate purchases profile bundle
    ↓
Credits are added to account
    ↓
Associate creates or selects client
    ↓
Associate sends assessment invitation
    ↓
One credit is reserved
    ↓
Client completes assessment
    ↓
Credit is consumed
    ↓
Result appears in client record
    ↓
Associate reviews and shares report
```

Credits should not be consumed merely because an invitation email was created unless the business rule explicitly requires it. Prefer a clear lifecycle such as:

```text
AVAILABLE → RESERVED → CONSUMED
                  ↘ CANCELED
                  ↘ EXPIRED
```

---

## 16. Client and Result Management

The professional portal should support:

* Client list
* Client search
* Client status
* Assessment history
* Pending invitations
* Completed assessments
* Remaining profile balance
* Result viewing
* Class A/Class C toggle
* Print
* PDF export
* Section-specific sharing
* Full-profile sharing
* Social-only sharing
* Leadership-only sharing
* Relationship-only sharing
* Resending invitations
* Revoking access where permitted
* Audit history

A result should be shareable without exposing unrelated client data.

---

## 17. API and Architecture Principles

The WIDP Cloud API should remain independent of any particular frontend.

The API should be responsible for:

* Validating assessment submissions
* Calculating scores
* Returning six behavioral measurements
* Returning temperament classifications
* Returning profile content
* Supporting report variants
* Supporting multiple languages
* Preserving version information
* Enforcing authorization

The web portal should be responsible for:

* User interaction
* Authentication
* Client management
* Assessment delivery
* Dashboard presentation
* Report rendering
* Purchasing workflows
* Inventory display
* PDF generation or requesting PDF generation
* Sharing workflows

A conceptual API response could resemble:

```json
{
  "assessmentId": "asmt_123",
  "questionnaire": {
    "audience": "adult",
    "language": "en",
    "version": "1.0"
  },
  "scores": {
    "social": {
      "demonstrated": 0,
      "desired": 0
    },
    "leadership": {
      "demonstrated": 0,
      "desired": 0
    },
    "relationship": {
      "demonstrated": 0,
      "desired": 0
    }
  },
  "profiles": {
    "social": {
      "primary": "Melancholy",
      "secondary": null,
      "sections": []
    },
    "leadership": {
      "primary": "Choleric",
      "secondary": "Phlegmatic",
      "sections": []
    },
    "relationship": {
      "primary": "Introverted Sanguine",
      "secondary": null,
      "sections": []
    }
  },
  "versions": {
    "scoring": "1.0",
    "content": "1.0"
  }
}
```

The zero values above are placeholders, not real score examples.

---

## 18. Domain Terminology Rules

Use these exact canonical names:

* WIDP
* Worley’s Identity Discovery Profile
* Temperament
* Choleric
* Sanguine
* Introverted Sanguine
* Phlegmatic
* Melancholy
* Social
* Leadership
* Relationship
* Demonstrated
* Desired
* Class A
* Class C
* Associate
* Affiliate
* Affiliate Manager

Avoid inconsistent substitutions such as:

* “Introvert Sanguine”
* “Introverted-Sanguine” unless used only as a machine code
* “Melancholic”
* “Choleric type personality”
* “Personality score”
* “Relationship behavior” when the intended term is Relationship Area
* “Wanted” instead of Desired in domain-level code

Machine-safe codes may be used internally, but they should map to canonical display names.

Example:

```ts
const temperamentLabels = {
  C: "Choleric",
  S: "Sanguine",
  IS: "Introverted Sanguine",
  P: "Phlegmatic",
  M: "Melancholy"
} as const;
```

---

## 19. Privacy and Safety Considerations

Assessment answers and reports should be treated as sensitive personal data.

The system should include:

* Role-based access control
* Tenant or account isolation
* Secure invitation tokens
* Expiring public links
* Audit logs
* Encryption in transit
* Appropriate encryption at rest
* Consent-aware sharing
* Minimal exposure of assessment responses
* Protection against one professional viewing another professional’s clients
* Clear ownership and access rules when a client changes Associates

Reports should include appropriate language explaining that WIDP is a temperament assessment and not a medical diagnosis.

---

## 20. Core Product Summary

WIDP is not a single-label personality quiz.

It is a multidimensional temperament assessment that:

* Uses five canonical temperaments
* Supports temperament blends
* Evaluates three behavioral areas
* Divides every area into Demonstrated and Desired regions
* Produces six primary measurements
* Uses a 1–6 response scale
* Generates detailed interpretive profile content
* Supports Class A and Class C report views
* Supports adult, youth, and multilingual variants
* Enables professional client management and assessment distribution
* Is delivered through a decoupled API and web-portal architecture

The most important implementation principle is:

> Preserve the distinction between what a person demonstrates toward others and what the person desires from others, independently across Social, Leadership, and Relationship.

That distinction is foundational to the WIDP assessment model and should remain visible throughout the questionnaire schema, scoring engine, API contracts, database model, reports, and user experience.
