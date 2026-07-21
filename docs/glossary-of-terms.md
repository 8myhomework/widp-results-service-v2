# WIDP Glossary of Terms

## Assessment

A structured WIDP questionnaire used to identify a person’s Temperament needs and desires across the Social, Leadership, and Relationship Areas.

The canonical WIDP assessment uses:

* 60 questions
* A 6-point response scale
* Values from 1 through 6
* Questions assigned to one Behavior Area
* Questions assigned to either the Demonstrated or Desired Region

An assessment produces six primary measurements and corresponding Temperament classifications.

---

## Assessment Answer

A participant’s response to a WIDP question.

Every answer must be an integer from `1` through `6`.

```ts
type AssessmentAnswer = 1 | 2 | 3 | 4 | 5 | 6;
```

Answers should be validated by both the frontend and backend.

---

## Assessment Credit

A purchased unit that allows an assessment to be assigned to or completed by one participant.

Assessment credits may also be called:

* Profile credits
* Profile inventory
* Assessment inventory

A credit may move through states such as:

```text
AVAILABLE → RESERVED → CONSUMED
                  ↘ EXPIRED
                  ↘ CANCELED
```

The precise point at which a credit is consumed should be controlled by a business rule.

---

## Assessment Instance

A specific assessment record created for a participant.

An assessment instance normally includes:

* Participant or client
* Questionnaire version
* Language
* Age group
* Answers
* Completion status
* Score results
* Profile results
* Creation and completion dates

An assessment definition describes the questionnaire itself, while an assessment instance represents one person’s use of that questionnaire.

---

## Associate

A trained or otherwise qualified WIDP professional who can use the professional portal to administer assessments and interpret results.

An Associate may generally:

* Purchase assessments
* Maintain a client list
* Send assessment invitations
* Administer questionnaires
* View results
* Interpret WIDP profiles
* Access Class A and Class C reports
* Print, export, or share profile results
* Maintain access to a client database

Associates may operate under an Affiliate or Affiliate Manager according to WIDP business rules.

---

## Affiliate

A WIDP professional who can generally perform Associate functions and may also participate in approved WIDP business-development activities.

An Affiliate may generally:

* Administer assessments
* Interpret results
* Manage clients
* Purchase assessment inventory
* Conduct approved informational presentations
* Bring in or support Associates
* Participate in approved commission relationships
* Receive pricing established or negotiated according to WIDP rules

An Affiliate is not automatically authorized to certify others.

---

## Affiliate Manager

A higher-level authorized WIDP professional who may manage Affiliates and Associates and conduct approved training or certification activities.

An Affiliate Manager may generally:

* Perform Associate and Affiliate functions
* Bring in Affiliates
* Train or certify authorized WIDP professionals
* Conduct approved seminars
* Receive commissions on qualifying downstream sales
* Retain eligible training fees
* Establish permitted pricing for people within their business structure

The WIDP hierarchy is intended to remain limited and should not become an unlimited multi-level recruitment structure.

---

## Age Group

The audience classification for a questionnaire or profile.

Current WIDP age-group concepts include:

* Adult
* Youth

Youth questionnaires and reports should remain separate from adult versions because wording, interpretation, and profile content may differ.

---

## Answer Scale

The canonical 6-point scale used by every WIDP assessment question.

Valid values are:

```text
1, 2, 3, 4, 5, 6
```

No neutral zero value is used.

The scale should be treated as a controlled domain rule rather than a configurable UI preference.

---

## Area

A major dimension of the WIDP assessment.

WIDP includes three Areas:

* Social
* Leadership
* Relationship

Each Area contains a Demonstrated Region and a Desired Region.

---

## Area Profile

The complete result for one WIDP Area.

An Area Profile usually contains:

* Area name
* Demonstrated score
* Desired score
* Primary Temperament
* Optional secondary Temperament
* Classification code
* Narrative profile sections
* Strengths
* Potential weaknesses
* Report-class-specific content

---

## Behavior

The observable actions or conduct of a person in a situation.

Within the WIDP framework, Behavior is not the same as Temperament.

Behavior may be influenced by:

* Temperament
* Character
* Personality
* Environment
* Circumstances
* Learned responses
* Personal choices

Behavior is the most visible layer of the person, but it does not necessarily reveal the person’s underlying Temperament.

---

## Behavior Area

The machine-readable property that identifies which WIDP Area a question belongs to.

Canonical values are:

```ts
type BehaviorArea = "S" | "L" | "R";
```

Where:

* `S` = Social
* `L` = Leadership
* `R` = Relationship

Every question must belong to exactly one Behavior Area.

---

## Blend

A result containing two Temperaments within one WIDP Area.

Examples include:

* Choleric–Phlegmatic
* Phlegmatic–Choleric
* Melancholy–Phlegmatic
* Phlegmatic–Introverted Sanguine
* Sanguine–Phlegmatic

The first Temperament is normally treated as primary and the second as secondary.

Blend order may be meaningful and should be preserved.

---

## Character

The part of a person shaped by environment, upbringing, culture, values, beliefs, relationships, and experience.

Within WIDP:

* Temperament is innate and stable.
* Character is shaped and may change.
* Personality is the presentation used in a situation.
* Behavior is the visible expression.

Character should not be used as a synonym for Temperament.

---

## Choleric

One of the five canonical WIDP Temperaments.

The Choleric pattern is generally associated with:

* Independence
* Leadership
* Decisiveness
* Achievement
* Control
* Productivity
* Strong will
* Rapid information processing
* Goal orientation

A Choleric result may indicate a strong need to direct circumstances, retain autonomy, make decisions, and accomplish objectives.

The exact meaning depends on:

* The Area
* The Demonstrated score
* The Desired score
* Whether the result is pure or blended
* The person’s complete three-Area profile

---

## Classification

The process of mapping calculated WIDP scores to a Temperament or Temperament blend.

Classification should be handled by the scoring domain rather than by the frontend.

A classification record may include:

```ts
type Classification = {
  code: string;
  primary: Temperament;
  secondary?: Temperament;
  isBlend: boolean;
};
```

---

## Classification Code

A machine-readable identifier representing a specific profile result.

A classification code may encode information such as:

* Language
* Age group
* Gendered report variant
* Report class
* Area
* Primary Temperament
* Secondary Temperament
* Intensity or special classification

Classification codes should not be used as user-facing labels without mapping them to canonical WIDP terminology.

---

## Class A Profile

One of the supported WIDP report presentations.

Class A generally contains detailed narrative interpretation for the person’s Area results.

The exact content is determined by official WIDP profile assets and business rules.

Class A should be treated as a report view of an assessment result, not as a separate assessment or scoring method.

---

## Class C Profile

One of the supported WIDP report presentations.

Class C generally contains detailed narrative interpretation and may additionally include:

* Key characteristics
* Probable strengths
* Potential weaknesses
* More summarized presentation elements

Class C uses the same underlying assessment scores as Class A.

Class A and Class C are alternate presentations of the same result, not independently scored profiles.

---

## Client

A person whose assessment is managed by an Associate, Affiliate, Affiliate Manager, counselor, consultant, educator, or other authorized WIDP professional.

A client record may contain:

* Identity and contact information
* Assessment invitations
* Assessment history
* Completed reports
* Notes
* Assigned professional
* Sharing history
* Consent or access status

Client data should be permission-controlled and isolated from unrelated professional accounts.

---

## Client Database

The professional user’s collection of client records, assessment records, results, and related activity.

Access to the client database may depend on:

* Active account status
* Monthly portal fee
* User role
* Organization permissions
* Data-retention rules

The client database should never be treated as globally shared across all WIDP professionals.

---

## Compulsive Range

A term used in some WIDP profile content to describe an especially intense or extreme expression of a need, desire, fear, dependency, control pattern, or other Temperament characteristic.

The exact determination must come from the official scoring algorithm.

The application should not infer a compulsive classification from descriptive text alone.

---

## Completion Certificate

A formal certificate indicating that a person completed an approved WIDP training program.

This may be sold or issued separately from:

* Assessment credits
* Web portal access
* CEUs
* Basic seminar training
* Advanced seminar training

The system should distinguish training completion certificates from assessment result reports.

---

## Content Version

The version of the official profile narratives and report assets used to generate a result.

Content versions should be preserved so historical reports can be reproduced.

```ts
type ContentVersion = string;
```

Updating profile text should not silently change previously generated reports unless the business explicitly authorizes regeneration.

---

## Continuing Education Unit

Also referred to as a **CEU**.

A credit associated with approved continuing education or professional training.

CEUs may be required by licensed professionals and may be issued according to training hours completed.

CEU data may include:

* Course
* Completion date
* Hours
* Credit amount
* Professional identifier
* Certificate status

---

## Demonstrated

One of the two WIDP Regions.

Demonstrated describes what the individual naturally directs, expresses, initiates, or shows toward other people.

Examples include:

* Social contact initiated toward others
* Leadership exerted toward others
* Affection expressed toward others

Canonical abbreviation:

```text
DEM
```

A useful interpretation is:

> Demonstrated is what the person naturally directs toward others.

---

## Demonstrated Score

The calculated score representing the Demonstrated Region of one WIDP Area.

A complete assessment produces:

* Social Demonstrated
* Leadership Demonstrated
* Relationship Demonstrated

The score should be preserved alongside the final Temperament classification.

---

## Desired

One of the two WIDP Regions.

Desired describes what the individual wants, needs, permits, expects, or prefers to receive from other people.

Examples include:

* Social contact wanted from others
* Leadership or direction accepted from others
* Affection or emotional closeness wanted from others

Canonical abbreviation:

```text
DES
```

A useful interpretation is:

> Desired is what the person wants from others.

---

## Desired Score

The calculated score representing the Desired Region of one WIDP Area.

A complete assessment produces:

* Social Desired
* Leadership Desired
* Relationship Desired

The Desired score is essential because outward behavior may not accurately reveal inward needs.

---

## Distribution Code

A code or token sent to a participant so they can access a specific assessment.

A distribution code may also be called:

* Assessment code
* Invitation code
* Access code
* Profile code

A secure distribution code should be:

* Unique
* Difficult to guess
* Time-limited where appropriate
* Associated with one assessment instance
* Auditable
* Revocable when business rules allow

---

## Emotional Biology

A WIDP term describing the person’s innate emotional design and underlying Temperament needs.

The term is used to emphasize that WIDP is intended to describe foundational emotional patterns rather than only visible behavior or situational personality.

In software documentation, this should be presented as WIDP framework terminology rather than as an independent medical or biological diagnosis.

---

## Full Profile

A report containing all three WIDP Areas:

* Social
* Leadership
* Relationship

A full profile may also include:

* Overview
* Graphs
* Temperament labels
* Demonstrated and Desired scores
* Strengths
* Potential weaknesses
* Interpretive content
* Report metadata

The system may also allow one Area to be exported or shared separately.

---

## GAP

A difference between related WIDP measurements, especially between Demonstrated and Desired scores.

A GAP may indicate a meaningful difference between:

* What the person expresses
* What the person wants to receive
* How the person appears
* What the person inwardly needs

A GAP should not automatically be labeled as a defect or disorder.

Its significance depends on:

* Area
* Score magnitude
* Temperament classification
* Life context
* Professional interpretation

---

## GAP Theory

The WIDP concept used to interpret differences between Demonstrated and Desired behavioral Regions.

GAP Theory helps explain how a mismatch between outward expression and inward desire may contribute to:

* Misunderstanding
* Unmet needs
* Internal tension
* Relationship conflict
* Stress
* Inaccurate assumptions by others

The implementation should preserve score differences so they remain available for interpretation.

---

## Gendered Profile Content

Legacy profile text that uses gender-specific pronouns or wording.

Examples may include separate profile assets for:

* Female
* Male

Gendered content should remain separate from the scoring algorithm.

The system should not assume that the questionnaire score changes based on pronouns unless official business rules explicitly require it.

---

## Graph

A visual representation of WIDP scores.

A graph may show:

* Six core measurements
* Demonstrated and Desired values
* Social, Leadership, and Relationship Areas
* Score differences
* Temperament regions
* Profile comparisons

Graph generation should use structured score data rather than parsing report text or HTML.

---

## HTML Profile Content

Legacy WIDP report content stored with HTML markup.

Example:

```html
<p>LEADERSHIP NEEDS AND DESIRES:<br />
Profile text...</p>
```

HTML content may be retained for backward compatibility, but new APIs should prefer structured JSON.

Application logic should not depend on parsing HTML to determine Temperament, Area, score, or section meaning.

---

## Identity Discovery

The process of helping an individual understand their foundational Temperament needs and desires.

Within WIDP, identity discovery focuses on understanding:

* The person’s innate emotional design
* How they naturally interact
* How they naturally lead or accept direction
* How they give and receive closeness
* Their probable strengths
* Their potential areas of conflict

---

## Introvert

Within WIDP, an introverted pattern generally indicates a lower need to initiate or sustain outward interaction in the relevant Area.

Introversion must be interpreted by Area.

A person can be:

* Introverted socially
* More directive in Leadership
* Highly expressive in close Relationships

A single global introvert label should not replace the full WIDP profile.

---

## Introverted Sanguine

One of the five canonical WIDP Temperaments.

The Introverted Sanguine commonly demonstrates less outward initiation while desiring significant inclusion, recognition, acceptance, affection, or engagement from others.

Common characteristics may include:

* Reserved outward presentation
* Difficulty initiating
* Strong response when invited or included
* Desire for recognition
* Sensitivity to rejection
* Loyalty
* Supportiveness
* People orientation that may not be outwardly obvious

Introverted Sanguine is a separate canonical Temperament and must not be collapsed into Sanguine.

---

## Invitation

A message or access mechanism sent to a participant so they can complete an assessment.

An invitation may include:

* Participant name
* Professional name
* Assessment link
* Secure token
* Expiration date
* Instructions
* Language selection
* Support contact

Invitation status may include:

* Draft
* Sent
* Opened
* Started
* Completed
* Expired
* Revoked

---

## Language Variant

A localized version of the questionnaire or profile content.

Supported or historically referenced languages include:

* English
* Spanish
* Portuguese

The system should distinguish:

* Interface language
* Questionnaire language
* Profile-content language
* PDF language
* Email language

Changing interface language should not silently change the official content version used for a historical result.

---

## Leadership Area

The WIDP Area concerned with:

* Decision-making
* Responsibility
* Authority
* Independence
* Dependence
* Achievement
* Recognition
* Direction
* Control
* Leadership and follower preferences

Canonical code:

```text
L
```

Leadership should normally be interpreted with either Social or Relationship rather than in isolation.

---

## Leadership Demonstrated

The degree to which a person naturally directs, influences, controls, leads, decides, or assumes responsibility toward others.

This value is part of the Leadership Area.

---

## Leadership Desired

The degree to which a person wants, needs, permits, or accepts direction, influence, decision-making, or control from others.

A low Desired Leadership score may indicate little desire for external direction.

A high Desired Leadership score may indicate a greater desire for support, shared responsibility, guidance, or direction, depending on the complete classification.

---

## Melancholy

One of the five canonical WIDP Temperaments.

The Melancholy pattern is generally associated with:

* Analytical thinking
* Privacy
* Precision
* Intellectual depth
* Sensitivity
* Perfectionism
* Discipline
* Careful decision-making
* High standards
* Need for competence

The interpretation depends on the Area and the Demonstrated/Desired score pair.

The canonical WIDP term is **Melancholy**, not “Melancholic.”

---

## Monthly Maintenance Fee

A recurring fee associated with continued access to the WIDP professional portal, software, and client database.

Business rules may restrict professional access or purchases when the account is not current.

Subscription and access state should be represented separately from the user’s certification role.

---

## Needs and Desires

A core WIDP report section explaining what the person naturally expresses and what the person wants or requires from others in a particular Area.

Needs and Desires may cover:

* Interaction
* Direction
* Recognition
* Achievement
* Affection
* Approval
* Privacy
* Stability
* Independence
* Support

The section title and content vary by Area and profile classification.

---

## Numerical Interpretation Model

The WIDP method for using calculated numerical values to determine Temperament characteristics, intensity, and blends.

Numbers do not represent moral value.

A higher or lower number should not be labeled automatically as better or worse.

The official scoring engine must remain the source of truth for interpreting numerical results.

---

## Participant

The person who answers a WIDP questionnaire.

A participant may be:

* A public purchaser
* A client of an Associate
* An employee
* A student
* A counseling client
* A seminar attendee
* A member of an organization

A participant is not necessarily the same as the purchasing account holder.

---

## Personality

The presentation or “mask” a person shows in a particular environment or situation.

Within WIDP, Personality may change based on:

* Audience
* Role
* Relationship
* Environment
* Expectations
* Immediate purpose

WIDP distinguishes Personality from Temperament because Temperament is treated as foundational and stable, while Personality may vary.

---

## Phlegmatic

One of the five canonical WIDP Temperaments.

The Phlegmatic pattern is generally associated with:

* Calmness
* Diplomacy
* Moderation
* Stability
* Practicality
* Consistency
* Conflict avoidance
* Conservation of energy
* Preference for routine
* Shared responsibility

The person’s exact needs depend on the Area and score pairing.

---

## Potential Weakness

A WIDP report description of a possible difficulty that may emerge when a Temperament need is unmet, overexpressed, misunderstood, or functioning in an unhealthy way.

Potential weaknesses are not guaranteed behaviors.

They should not be presented as diagnoses or permanent defects.

Preferred language includes:

* Potential challenge
* Possible difficulty
* Area to monitor
* Risk under stress

---

## Primary Temperament

The leading Temperament classification within an Area.

A result may contain:

* One primary Temperament
* One primary and one secondary Temperament

The primary Temperament should be stored separately from the formatted blend label.

---

## Probable Strength

A positive capability, tendency, or resource associated with a WIDP classification.

Probable strengths are likely tendencies, not guarantees.

They should be interpreted in combination with:

* Area
* Region scores
* Blend
* Environment
* Personal development
* Current functioning

---

## Profile

The interpreted result generated from a completed WIDP assessment.

A profile may include:

* Scores
* Temperament classifications
* Blends
* Graphs
* Needs and Desires
* Perceptions
* Work orientation
* Emotional orientation
* Motivation
* Rejection/Acceptance patterns
* Strengths
* Potential weaknesses

---

## Profile Asset

An official content resource used to generate a WIDP report.

A profile asset may be identified by:

* Language
* Age group
* Gendered wording
* Area
* Class A or Class C
* Temperament
* Blend
* Classification code

Profile assets should be versioned and treated as controlled WIDP intellectual property.

---

## Profile Content

The narrative interpretation included in a WIDP result.

Profile content should ideally be stored in structured sections rather than one undifferentiated HTML string.

```ts
type ProfileSection = {
  key: string;
  title: string;
  content: string;
};
```

---

## Profile Inventory

The number of assessment credits available to a professional account.

Inventory should distinguish between:

* Purchased
* Available
* Reserved
* Consumed
* Expired
* Refunded
* Transferred
* Manually adjusted

Every inventory change should be auditable.

---

## Profile Report

The rendered human-readable output of an assessment.

A Profile Report may be delivered as:

* Web page
* PDF
* Printed document
* Email attachment
* Secure shared link
* Individual Area report
* Full profile

The report is a presentation of the assessment result, not the source of truth for scoring.

---

## Public User

A person using the public-facing WIDP website without a professional WIDP role.

A public user may:

* Learn about WIDP
* Purchase an individual assessment
* Choose an available language or age group
* Complete an assessment
* Receive a report
* Find a professional
* Request consultation
* Purchase books or related public products

Public pricing and professional pricing should be handled separately.

---

## Questionnaire

The ordered collection of WIDP questions presented to a participant.

The canonical question shape is:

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

The questionnaire should be versioned.

---

## Questionnaire Definition

The reusable specification for a WIDP questionnaire.

It may contain:

* Questions
* Language
* Age group
* Version
* Instructions
* Display order
* Scoring metadata
* Publication status

It does not contain a participant’s answers.

---

## Questionnaire Version

The identifier for the exact set, wording, order, and metadata of questions used in an assessment.

Historical assessment results should retain the questionnaire version used at completion.

---

## Region

One of the two measurement directions used within every WIDP Area.

Canonical Regions are:

* Demonstrated
* Desired

Canonical codes are:

```ts
type Region = "DEM" | "DES";
```

Every question belongs to one Region.

---

## Rejection/Acceptance Profile

A report section describing the person’s probable sensitivity to rejection, need for acceptance, response to disapproval, and manner of accepting or rejecting others.

This section should be interpreted carefully and should not be treated as a clinical diagnosis.

---

## Relationship Area

The WIDP Area concerned with emotionally close, one-to-one relationships.

It includes:

* Affection
* Emotional closeness
* Love
* Approval
* Trust
* Intimacy
* Commitment
* Emotional sharing
* Relationship dependence or independence

Canonical code:

```text
R
```

The Relationship Area is distinct from general sociability.

---

## Relationship Demonstrated

The degree and manner in which a person naturally expresses affection, closeness, emotional involvement, love, or relational energy toward others.

---

## Relationship Desired

The degree and manner in which a person wants to receive affection, closeness, reassurance, approval, love, or emotional involvement from others.

Differences between Relationship Demonstrated and Relationship Desired may be especially important in close relationships.

---

## Report Class

The selected presentation format for a WIDP result.

Canonical values are:

```ts
type ProfileClass = "A" | "C";
```

The report class should not alter the underlying assessment scores.

---

## Report Section

A named block of official WIDP profile content.

Common sections include:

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

---

## Result

The structured output of the scoring process.

A result should contain more than a rendered report.

Recommended components include:

```ts
type AssessmentResult = {
  assessmentId: string;
  scores: AssessmentScores;
  areaResults: BehavioralResult[];
  questionnaireVersion: string;
  scoringVersion: string;
  contentVersion: string;
  scoredAt: string;
};
```

---

## Scoring Engine

The service or domain component that converts validated questionnaire answers into WIDP scores and classifications.

The scoring engine should be responsible for:

* Grouping answers
* Applying official mappings
* Calculating Area and Region scores
* Determining Temperaments
* Determining blends
* Producing classification codes
* Returning version metadata

The frontend should not duplicate the scoring algorithm.

---

## Scoring Version

The identifier for the exact scoring algorithm used to calculate a result.

A scoring version should be stored with every completed assessment to ensure reproducibility and auditability.

---

## Secondary Temperament

The second Temperament in a blended Area result.

Example:

```text
Choleric–Phlegmatic
```

In this example:

* Choleric is primary.
* Phlegmatic is secondary.

The secondary Temperament should remain optional in the data model.

---

## Section-Specific Report

A report or export containing only selected WIDP Areas or sections.

Examples include:

* Social only
* Leadership only
* Relationship only
* Strengths only
* Full profile without raw answers

Authorization and sharing rules should be applied to every section-specific report.

---

## Sanguine

One of the five canonical WIDP Temperaments.

The Sanguine pattern is generally associated with:

* Sociability
* Communication
* Enthusiasm
* Emotional expression
* Recognition
* Approval
* Affection
* Activity
* People orientation
* Fast movement between people or situations

Interpretation depends on the Area, score pair, blend, and complete profile.

---

## Social Area

The WIDP Area concerned with general social and career-related interaction.

It includes:

* Casual relationships
* Group interaction
* Social participation
* Work associations
* Communication
* General social energy
* Information-processing tendencies in social functioning

Canonical code:

```text
S
```

The Social Area should not be used to infer emotional intimacy without reviewing the Relationship Area.

---

## Social Demonstrated

The degree to which a person naturally initiates, expresses, or directs general social interaction toward others.

---

## Social Desired

The degree to which a person wants others to initiate, include, recognize, engage, or interact with them socially.

A person can demonstrate little social initiation while desiring substantial inclusion from others.

---

## Structured JSON

The preferred API format for WIDP results.

Structured JSON allows the application to separate:

* Scores
* Classifications
* Narrative content
* Graph data
* Language
* Report class
* Version information

This supports web, PDF, mobile, email, and third-party integrations without coupling the scoring engine to one user interface.

---

## Temperament

The foundational WIDP concept describing a person’s innate and relatively stable emotional needs, desires, and response patterns.

Within WIDP, Temperament is distinguished from:

* Character
* Personality
* Behavior

Temperament is assessed across three separate Areas rather than assigned as one universal label.

---

## Temperament Code

A machine-readable abbreviation for a Temperament.

Recommended mappings are:

```ts
const temperamentLabels = {
  C: "Choleric",
  S: "Sanguine",
  IS: "Introverted Sanguine",
  P: "Phlegmatic",
  M: "Melancholy"
} as const;
```

Codes should always map back to canonical display names.

---

## Temperament Result

The Temperament classification for one Area.

```ts
type TemperamentResult = {
  primary: Temperament;
  secondary?: Temperament;
  isBlend: boolean;
};
```

A complete WIDP profile has one Temperament Result for each of the three Areas.

---

## Three-Area Profile

The complete combination of the person’s:

* Social result
* Leadership result
* Relationship result

A person should not be reduced to one Temperament based on only one Area.

Example:

```text
Social: Melancholy
Leadership: Choleric–Phlegmatic
Relationship: Introverted Sanguine
```

---

## Training Package

A purchasable combination of WIDP education, access, assessments, certificates, CEUs, or related services.

A package may include:

* Portal access
* Assessment credits
* Basic seminar
* Advanced seminar
* CEUs
* Completion certificate
* Language access

Package entitlements should be modeled separately from payment transactions.

---

## User Role

The authorization category assigned to an account.

Possible roles include:

```ts
type UserRole =
  | "PUBLIC_USER"
  | "ASSOCIATE"
  | "AFFILIATE"
  | "AFFILIATE_MANAGER"
  | "ADMIN";
```

Certification role, billing status, and organization membership should remain separate fields.

---

## WIDP

The acronym for **Worley’s Identity Discovery Profile**.

WIDP refers to the broader framework and product ecosystem, including:

* Temperament theory
* Questionnaire
* Scoring model
* Profile content
* Professional training
* Client-management portal
* Assessment purchasing
* Report generation
* API integrations

---

## WIDP Cloud API

The cloud-based service that exposes WIDP assessment and profile capabilities to applications.

The API may return:

* Assessment scores
* Social results
* Leadership results
* Relationship results
* Demonstrated values
* Desired values
* Temperament classifications
* Profile content
* Report metadata
* Version information

The API should remain decoupled from the user interface.

---

## WIDP Professional Portal

The authenticated platform used by Associates, Affiliates, Affiliate Managers, and administrators.

The portal may support:

* Client management
* Assessment purchasing
* Inventory tracking
* Invitation distribution
* Result viewing
* Class A/Class C toggle
* PDF export
* Sharing
* Training access
* CEU management
* Commission tracking
* Account and subscription management

---

## Work Orientation

A report section describing probable work-related patterns.

It may address:

* Task orientation
* People orientation
* Pace
* Organization
* Independence
* Teamwork
* Leadership
* Motivation
* Need for structure
* Response to authority
* Risk tolerance
* Energy use

Work Orientation should be interpreted with the Social and Leadership Areas.

---

## Worley’s Identity Discovery Profile

The full name of WIDP.

It is a Temperament assessment framework developed by Dr. John Wayne Worley to identify a person’s underlying needs and desires across Social, Leadership, and Relationship functioning.

The model evaluates both Demonstrated behavior toward others and Desired behavior from others.
