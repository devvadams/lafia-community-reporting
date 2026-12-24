PRODUCT REQUIREMENTS DOCUMENT

Geolocation-Based Community Problem Reporting System with Hotspot
Mapping

Lafia Metropolis, Nasarawa State, Nigeria

Version 1.0 Prepared for software design and implementation December
2026

PROJECT SCOPE: UNDERGRADUATE WEB-BASED PROTOTYPE

# Document Control

| Item \| Details \|

| --- \| --- \|

| Product \| Geolocation-Based Community Problem Reporting System with
  Hotspot Mapping \|

| Study area \| Lafia Local Government Area, Nasarawa State, Nigeria \|

| Document \| Product Requirements Document (PRD) \|

| Version \| 1.0 \|

| Status \| Baseline requirements for implementation \|

| Primary platform \| Responsive web application \|

| Development approach \| Iterative development guided by Agile
  principles \|

# Contents

-   1.  Product Overview
-   2.  Problem Statement and Product Vision
-   3.  Goals and Success Criteria
-   4.  Users and Roles
-   5.  Scope and Boundaries
-   6.  Functional Requirements
-   7.  Business Rules and Workflows
-   8.  Data Requirements and Database Design
-   9.  Technical Architecture and Technology Stack
-   10. User Interface and Experience Requirements
-   11. Non-Functional Requirements
-   12. Security, Privacy and Data Quality
-   13. Map and Hotspot Visualisation
-   14. Acceptance Criteria
-   15. Testing and Evaluation
-   16. Delivery Roadmap
-   17. Risks, Assumptions and Dependencies
-   18. Open Decisions

# 1. Product Overview

The Geolocation-Based Community Problem Reporting System with Hotspot
Mapping is a responsive web-based prototype intended to provide
residents of Lafia LGA with a structured way to submit reports about
selected community problems. Reports will include a category,
description, submission date and time, and geographic location where
available. An optional photograph may be attached.

An administrator dashboard will support the review of submitted reports,
identification of suspected duplicates, report-status management and
map-based inspection of accepted report concentrations. The map will use
a descriptive heatmap to show relative concentrations in the available
dataset.

## 1.1 Product Summary

| Attribute \| Description \|

| --- \| --- \|

| Product type \| Responsive web application / academic prototype \|

| Primary users \| Residents and authorised administrators \|

| Geographic scope \| Lafia LGA, Nasarawa State \|

| Problem categories \| Infrastructure, flooding, security and public
  health \|

| Core value \| Structured geotagged reporting connected to
  administrative review and spatial visualisation \|

| Primary output \| A working prototype, tested workflows and
  descriptive report-density map \|

# 2. Problem Statement and Product Vision

Community problems may be reported through telephone calls, personal
visits and informal messages. Information received through separate
channels may not consistently include a standard category, precise
geographic coordinates, supporting evidence or a traceable status.
Retrieving and comparing reports by location or category can therefore
require additional manual effort.

The project does not assume that no reporting channels or official
administrative procedures exist in Lafia LGA. It addresses the need for
a prototype that demonstrates how selected community reports can be
submitted through one structured web interface, stored with location
information, reviewed by an administrator and displayed geographically.

## 2.1 Product Vision

Provide a simple and accessible web-based reporting channel that
organises selected community problem reports by category and location,
and gives authorised administrators a practical interface for reviewing
submissions and understanding where accepted reports are concentrated.

# 3. Goals and Success Criteria

-   Allow residents to submit reports under the four defined categories.

-   Capture a report location through browser geolocation where
    permission is granted, or through manual map selection.

-   Store report details and geographic data in PostgreSQL/PostGIS with
    appropriate access controls.

-   Provide administrators with report review, suspected-duplicate
    flagging and status-management functions.

-   Display accepted report concentrations on an interactive map with
    useful category, date and area filters.

-   Evaluate the prototype through functional tests, controlled spatial
    test data and a System Usability Scale assessment involving
    approximately 10--15 participants.

## 3.1 Success Measures

| Area \| Measure \| Evaluation method \|

| --- \| --- \| --- \|

| Reporting \| A resident can complete and submit a valid report \|
  Functional test \|

| Location \| The system stores a valid point when location is provided
  \| Controlled coordinate tests \|

| Administration \| An administrator can review a report and change its
  status \| Role-based workflow test \|

| Duplicate handling \| Potentially similar reports can be flagged for
  human review \| Test cases using similar category, time and location
  \|

| Mapping \| Accepted reports appear in the correct geographic position
  and heat layer \| Controlled spatial tests \|

| Usability \| Usability is assessed with approximately 10--15
  participants \| System Usability Scale (SUS) \|

# 4. Users and Roles

| Role \| Description \| Permissions \|

| --- \| --- \| --- \|

| Resident \| A member of the public using the reporting interface. \|
  Create an account/sign in; submit reports; view own submitted reports
  and their available statuses. \|

| Administrator \| An authorised person responsible for reviewing
  reports. \| View reports in the administrative workspace; review
  submissions; mark valid, duplicate or rejected; update report status;
  view filtered map and heatmap. \|

| System administrator \| A privileged operator responsible for
  application administration. \| Manage administrator access and
  system-level configuration. This role may initially be assigned to a
  privileged administrator. \|

Access to administrative functions must be enforced by server-side
authorisation and database policies. Hiding an administrator link in the
user interface is not sufficient access control.

# 5. Scope and Boundaries

## 5.1 In Scope

-   Responsive web interface for desktop and mobile browsers.

-   Email-based authentication using Supabase Auth.

-   Report submission for infrastructure, flooding, security and
    public-health problems.

-   Description, date/time, geographic location and optional photograph.

-   Browser geolocation with user permission and manual point selection
    on an interactive map.

-   Required-field and coordinate validation, including study-boundary
    checks where reliable boundary data is available.

-   Resident view of their submitted reports.

-   Administrator dashboard for report review, filtering and status
    management.

-   Possible-duplicate flagging for administrator inspection.

-   Interactive map and descriptive heatmap of accepted reports.

-   Functional testing, controlled spatial testing and SUS-based
    usability evaluation.

## 5.2 Out of Scope

-   A dedicated Android or iOS mobile application.

-   Phone-number OTP authentication.

-   Offline report submission and automatic background synchronisation.

-   Emergency dispatch, emergency-response coordination or integration
    with government operational systems.

-   Automatic verification of the truth of a resident's report.

-   AI-based prediction, automated risk scoring or predictive hotspot
    forecasting.

-   A guarantee that administrators or public authorities will resolve
    reported problems.

-   Guaranteed real-time updates or a fixed automatic map-refresh
    interval.

-   A claim that the prototype represents every incident occurring
    across Lafia LGA.

# 6. Functional Requirements

Priority labels: Must = required for the prototype; Should = desirable
if time and service limits permit.

## 6.1 Authentication and Account Access

FR-01 --- Resident registration \[Must\] The system shall allow a
resident to create an account using the configured email-based
authentication flow.

FR-02 --- Sign in and sign out \[Must\] The system shall allow
registered users to sign in and securely sign out.

FR-03 --- Role-based access \[Must\] The system shall distinguish
resident and administrator permissions and prevent unauthorised access
to administrative operations.

FR-04 --- Session handling \[Must\] Protected pages and actions shall
require a valid authenticated session.

## 6.2 Community Report Submission

FR-05 --- Select category \[Must\] A report shall be assigned to one of
four categories: infrastructure, flooding, security or public health.

FR-06 --- Enter description \[Must\] A resident shall provide a textual
description of the reported problem. Required-field validation shall
prevent empty submissions.

FR-07 --- Capture submission time \[Must\] The system shall record the
submission date and time for each report.

FR-08 --- Attach photograph \[Should\] A resident should be able to
attach an optional photograph, subject to file type, size and storage
limits.

FR-09 --- Submit report \[Must\] The system shall validate and store a
valid report and provide a clear submission result to the resident.

FR-10 --- View own reports \[Must\] An authenticated resident shall be
able to view reports associated with their account and the available
status of each report.

## 6.3 Geolocation

FR-11 --- Use device location \[Must\] The system shall request browser
location permission and use the returned coordinates when the resident
permits access.

FR-12 --- Manual map location \[Must\] If device location is unavailable
or permission is denied, the resident shall be able to select a point
manually on the map.

FR-13 --- Validate coordinates \[Must\] The system shall validate
coordinate values and check whether a point falls within the configured
Lafia study boundary when reliable boundary data is available.

FR-14 --- Administrative area assignment \[Must\] The system may assign
a ward or administrative area from a reliable boundary dataset. If
reliable ward boundaries are unavailable, the system shall retain the
selected point without claiming a verified ward assignment.

## 6.4 Administrator Dashboard and Review

FR-15 --- View reports \[Must\] An authorised administrator shall be
able to view submitted reports in a dashboard.

FR-16 --- Filter reports \[Must\] The dashboard shall support filtering
by category, report status, review decision, date range and
administrative area where available.

FR-17 --- Review decision \[Must\] An administrator shall be able to
mark a report as valid, duplicate or rejected.

FR-18 --- Update report status \[Must\] An administrator shall be able
to update a report through the statuses submitted, acknowledged, in
progress and resolved.

FR-19 --- Record review action \[Should\] The system should retain the
reviewer, decision and review timestamp for administrative traceability.

FR-20 --- Flag possible duplicates \[Must\] The system shall flag
potentially similar reports using configurable similarity checks
involving category, proximity, description and submission time. A flag
shall prompt human review and shall not automatically delete or reject a
report.

## 6.5 Map and Hotspot Visualisation

FR-21 --- Display report points \[Must\] The administrator map shall
display report locations that are eligible for display under the
configured review rules.

FR-22 --- Display heatmap \[Must\] The system shall provide a
descriptive density heatmap using accepted report locations.

FR-23 --- Filter map data \[Must\] An administrator shall be able to
filter map data by category, date range and administrative area where
that information is available.

FR-24 --- Refresh map data \[Must\] The administrator shall be able to
reload or request updated map data. The prototype does not promise
real-time updates or a fixed refresh interval.

FR-25 --- Explain heatmap meaning \[Must\] The interface shall make
clear that the heatmap represents relative concentration in the
available report dataset, not verified incident prevalence or predictive
risk.

# 7. Business Rules and Workflows

## 7.1 Report Review and Status Are Separate

The review decision and operational report status represent different
concepts and must be stored separately. Review decision describes the
administrator's assessment of the submission: pending review, valid,
duplicate or rejected. Operational status describes progress: submitted,
acknowledged, in progress or resolved.

| Concept \| Values \| Purpose \|

| --- \| --- \| --- \|

| Review decision \| Pending review; valid; duplicate; rejected \|
  Records whether the submitted information is accepted for use,
  considered a duplicate or rejected. \|

| Report status \| Submitted; acknowledged; in progress; resolved \|
  Records the administrative progress of a report. \|

## 7.2 Resident Reporting Workflow

1.  Resident opens the reporting page and signs in.

2.  Resident selects one of the four report categories and enters a
    description.

3.  Resident allows device location or selects a point manually on the
    map.

4.  Resident optionally attaches a photograph.

5.  System validates required fields, file constraints and geographic
    coordinates.

6.  System stores the report and assigns the initial review decision and
    report status.

7.  Resident receives a submission confirmation and can view the report
    in their account.

## 7.3 Administrator Review Workflow

1.  Administrator signs in and opens the protected dashboard.

2.  Administrator inspects the report details, location and optional
    photograph.

3.  System may show a possible-duplicate flag where a similar report is
    detected.

4.  Administrator marks the report valid, duplicate or rejected.

5.  For an accepted report, the administrator updates its operational
    status as work progresses.

6.  The report and its status are reflected in the resident's report
    view and the applicable administrative map views.

## 7.4 Duplicate Handling Rules

-   Duplicate detection is advisory and must not make a final review
    decision.

-   The system must not automatically delete a report because it
    resembles another report.

-   Administrators must be able to inspect the flagged reports and
    decide how to classify them.

-   The implementation should retain enough information to understand
    why a report was flagged.

# 8. Data Requirements and Database Design

PostgreSQL hosted through Supabase will store application records.
PostGIS will support geographic point storage and spatial queries. The
exact schema may be refined during implementation, but the following
logical entities are required.

| Entity \| Purpose \| Representative attributes \|

| --- \| --- \| --- \|

| User \| Stores account and role information. \| id, email, role,
  created_at \|

| Report \| Stores the main community problem submission. \| id,
  user_id, category, description, submitted_at, review_decision, status
  \|

| Report Location \| Stores the geographic point and area association.
  \| report_id, geometry/location, latitude/longitude if needed,
  administrative_area_id where verified \|

| Report Image \| Stores metadata and storage reference for an optional
  photograph. \| id, report_id, storage_path, content_type, uploaded_at
  \|

| Administrative Area \| Represents available Lafia administrative or
  ward boundaries. \| id, name, boundary_geometry, source/metadata \|

| Report Review \| Stores administrator review decisions and notes. \|
  id, report_id, reviewer_id, decision, note, reviewed_at \|

| Report Status History \| Maintains a record of report status changes.
  \| id, report_id, previous_status, new_status, changed_by, changed_at
  \|

## 8.1 Data Integrity Rules

-   Each report must have a unique identifier and a valid relationship
    to its submitting user where authentication is required.

-   Category, review decision and report status must use controlled
    values rather than arbitrary free text.

-   Geographic coordinates must be validated before being stored.

-   Spatial data must use a consistent coordinate reference system.
    PostGIS geometry types and indexes should be selected to suit the
    map and spatial queries.

-   A GiST spatial index should be considered for efficient
    location-based filtering.

-   Review history and status history should be retained separately.

-   Optional photographs should be stored in Supabase Storage, while the
    database stores the relevant file reference and metadata.

-   Database constraints and Row Level Security (RLS) policies must
    protect user and administrative data.

# 9. Technical Architecture and Technology Stack

The application will follow a three-layer web architecture. The browser
presents the user interface; the application layer handles validation,
reporting and administrative operations; and Supabase-hosted services
provide authentication, database and file storage.

| Layer / Concern \| Technology \| Responsibility \|

| --- \| --- \| --- \|

| Presentation \| Next.js and React \| Responsive pages, navigation,
  forms and user interactions. \|

| Styling \| Tailwind CSS \| Mobile-first and responsive interface
  styling. \|

| Application logic \| Next.js application routes / server-side logic \|
  Input validation, report operations, role checks and administrative
  actions. \|

| Authentication \| Supabase Auth \| Email-based registration, sign-in
  and session handling. \|

| Database \| PostgreSQL on Supabase \| Structured application data and
  relational integrity. \|

| Spatial database \| PostGIS \| Geographic point storage and spatial
  queries. \|

| File storage \| Supabase Storage \| Optional report photographs,
  subject to service limits. \|

| Interactive mapping \| Leaflet \| Interactive map display and point
  interaction. \|

| Heatmap \| Leaflet.heat \| Client-side descriptive report-density
  visualisation. \|

## 9.1 High-Level Architecture

1.  Resident or administrator uses a browser on a desktop or mobile
    device.

2.  Next.js and React render the responsive interface and handle
    application workflows.

3.  Supabase Auth manages email-based user authentication.

4.  Application operations interact with Supabase-hosted PostgreSQL and
    PostGIS.

5.  Supabase Storage stores optional report photographs.

6.  Leaflet displays report points; Leaflet.heat renders the descriptive
    density layer from eligible report locations.

## 9.2 Implementation Notes

-   Use environment variables for service configuration and never expose
    privileged service-role credentials in browser code.

-   Apply Supabase Row Level Security policies to resident-owned records
    and administrator-only operations.

-   Validate input on both the client and trusted server/database
    boundary.

-   Use database migrations to version schema changes.

-   Keep map rendering separate from the data-access and report-review
    logic.

-   A free-tier hosting or storage plan may have quotas and operational
    limits; these must be checked during deployment.

# 10. User Interface and Experience Requirements

| Screen \| Main content and actions \|

| --- \| --- \|

| Landing page \| Brief product explanation, sign-in/register links and
  entry point to reporting. \|

| Register / Sign in \| Email-based account creation and authentication.
  \|

| Submit report \| Category, description, location selector, optional
  photo and submit action. \|

| My reports \| Resident's submitted reports, dates, review state and
  operational status. \|

| Administrator dashboard \| Summary counts and access to report queue,
  filters and map. \|

| Report detail / review \| Full report information, location, image,
  duplicate flag, review decision and status controls. \|

| Administrative map \| Report points, heatmap, category/date/area
  filters and map refresh action. \|

## 10.1 Design Principles

-   Use a mobile-first layout because residents may access the system
    from phones.

-   Keep report submission short, clearly labelled and easy to
    understand.

-   Use clear validation messages and confirmation feedback.

-   Provide a visible alternative when browser geolocation is denied or
    unavailable.

-   Use consistent labels for review decisions and report statuses.

-   Use a restrained, trustworthy visual style with strong contrast and
    legible typography.

-   Avoid communicating that a report has been resolved merely because
    it has been submitted or acknowledged.

# 11. Non-Functional Requirements

| ID \| Quality attribute \| Requirement \|

| --- \| --- \| --- \|

| NFR-01 \| Usability \| Core reporting and administrative tasks should
  be understandable without specialist GIS knowledge. \|

| NFR-02 \| Responsiveness \| The interface shall adapt to common
  mobile, tablet and desktop screen sizes. \|

| NFR-03 \| Performance \| Pages and forms should avoid unnecessary
  payloads; map data should be filtered and limited to what the current
  view requires. \|

| NFR-04 \| Security \| Authentication, server-side authorisation, RLS
  and secure handling of secrets shall be implemented. \|

| NFR-05 \| Data integrity \| Required fields, controlled values,
  foreign keys and coordinate validation shall be used where applicable.
  \|

| NFR-06 \| Maintainability \| The codebase should separate interface
  components, feature logic, data access and shared utilities. \|

| NFR-07 \| Compatibility \| The system should be tested in current
  major browsers available to the project team. \|

| NFR-08 \| Connectivity \| The application requires an internet
  connection for normal submission and retrieval; offline operation is
  not included. \|

| NFR-09 \| Privacy \| Only information needed for reporting and
  administration should be collected and exposed to authorised roles. \|

| NFR-10 \| Reliability \| The system should provide clear errors when
  authentication, database, location or file operations fail. \|

# 12. Security, Privacy and Data Quality

## 12.1 Access Control

-   Residents may access their own account and reports, but must not
    read or modify another resident's private records.

-   Administrative report review and status changes must be restricted
    to authorised administrators.

-   RLS policies must be configured and tested for the relevant database
    tables.

-   Administrative privileges must not be granted solely because a
    client sends an administrator role value.

## 12.2 Privacy and Responsible Handling

-   Explain why location and optional photographs are requested.

-   Request browser location permission through the browser's standard
    permission flow.

-   Avoid exposing resident email addresses or other personal details on
    public-facing map views.

-   Restrict access to uploaded photographs according to the intended
    report visibility and role rules.

-   Define reasonable retention and deletion procedures before
    real-world deployment.

## 12.3 Data Quality Limitations

Resident-submitted information may be incomplete, inaccurate, biased or
duplicated. Required-field validation, coordinate checks, administrator
review and duplicate flags can reduce some problems, but they cannot
guarantee that every false or inaccurate report will be detected.

# 13. Map and Hotspot Visualisation

The administrative map will display eligible report locations and a
descriptive heatmap of accepted reports. Leaflet will provide the
interactive map and Leaflet.heat will render the density layer. PostGIS
will store report geometries and support spatial filtering.

## 13.1 Map Requirements

-   Display report points at their stored geographic locations.

-   Provide a heatmap based on accepted reports, subject to the selected
    review rules.

-   Allow filtering by category, date range and administrative area
    where available.

-   Use an appropriate base map and acknowledge the data and service
    terms of the chosen tile provider.

-   Allow administrators to reload or request updated map data.

## 13.2 Interpretation and Limitations

A hotspot in this project means an area with a relatively high
concentration of reports in the available dataset. It does not, by
itself, prove that the underlying incident rate or risk is higher there.
Report density can be affected by population, awareness, internet
access, willingness to report and the distribution of participating
users. The heatmap is descriptive, not predictive, and the prototype
will not claim statistical significance from visual density alone.

Distance-based clustering, if implemented as an optional extension, must
use an appropriate projected coordinate reference system and documented
parameters. The heatmap remains the primary visualisation specified for
the prototype.

# 14. Acceptance Criteria

| ID \| Acceptance criterion \|

| --- \| --- \|

| AC-01 \| A resident can register and sign in using the configured
  email-based authentication flow. \|

| AC-02 \| A resident can submit a report using one of the four defined
  categories. \|

| AC-03 \| A report cannot be submitted without the required category
  and description. \|

| AC-04 \| A resident can use browser geolocation when permission is
  granted. \|

| AC-05 \| A resident can manually select a report point when device
  location is unavailable or denied. \|

| AC-06 \| The system validates coordinate values and applies the
  configured study-boundary check where boundary data is available. \|

| AC-07 \| An optional photograph can be attached within configured file
  constraints. \|

| AC-08 \| A valid report is stored and associated with the correct
  submitting account. \|

| AC-09 \| A resident can view their own submitted reports and available
  statuses. \|

| AC-10 \| A non-administrator cannot access protected administrative
  functions or data. \|

| AC-11 \| An administrator can view and filter submitted reports. \|

| AC-12 \| An administrator can mark a report valid, duplicate or
  rejected. \|

| AC-13 \| An administrator can update report status to submitted,
  acknowledged, in progress or resolved. \|

| AC-14 \| Potential duplicates are flagged for human review and are not
  automatically deleted or rejected. \|

| AC-15 \| The administrative map displays eligible report points at
  their stored locations. \|

| AC-16 \| The heatmap represents accepted report concentrations and can
  be filtered by supported criteria. \|

| AC-17 \| The interface communicates that the heatmap is descriptive
  and does not prove incident prevalence or predict risk. \|

# 15. Testing and Evaluation

## 15.1 Functional Testing

Test registration and sign-in, report validation, report submission,
optional image handling, resident report access, administrator
permissions, review decisions, status changes, duplicate flags, map
display and filtering. Tests should include valid inputs, invalid inputs
and failure conditions.

## 15.2 Controlled Spatial Testing

Use predefined test-point groupings to check whether stored points
appear in the expected locations and whether the heatmap visually
reflects the designed groupings. These controlled tests assess the
prototype's spatial handling; they are not field verification of
real-world hotspots.

## 15.3 Usability Evaluation

Conduct a System Usability Scale (SUS) assessment involving
approximately 10--15 participants. Participants should attempt
representative tasks such as locating the reporting function, submitting
a report, selecting a location, viewing report status and interpreting
the map. Report the participant group and results transparently; do not
generalise the results to all residents of Lafia LGA.

## 15.4 Requirements Gathering

The project report specifies a structured questionnaire involving
approximately 30--50 residents from selected communities or wards in
Lafia LGA. This sample is intended to inform prototype requirements and
is not statistically representative of the entire LGA.

# 16. Delivery Roadmap

| Phase \| Work items \| Deliverable \|

| --- \| --- \| --- \|

| 1. Foundation \| Create repository, initialise Next.js, configure
  Tailwind and environment variables. \| Running application shell and
  documented setup. \|

| 2. Data and access \| Configure Supabase, authentication, database
  migrations, roles and RLS. \| Secure data foundation. \|

| 3. Reporting \| Build report form, validation, location selection and
  optional photo upload. \| Resident report submission workflow. \|

| 4. Resident area \| Build own-reports list and report detail/status
  view. \| Resident reporting history. \|

| 5. Administration \| Build dashboard, report queue, filters, review
  decisions and status changes. \| Administrative workflow. \|

| 6. Mapping \| Integrate Leaflet, report points, heatmap and map
  filters. \| Administrative spatial visualisation. \|

| 7. Quality assurance \| Run functional tests, controlled spatial tests
  and SUS evaluation; fix defects. \| Tested prototype and evaluation
  notes. \|

| 8. Deployment \| Deploy the web application, configure production
  environment and document limitations. \| Accessible prototype and
  README. \|

# 17. Risks, Assumptions and Dependencies

| Risk / dependency \| Potential impact \| Mitigation \|

| --- \| --- \| --- \|

| Unreliable or unavailable ward boundary data \| Automatic ward
  assignment may be inaccurate or unavailable. \| Use a reliable
  boundary source where available; otherwise retain coordinates without
  claiming verified ward assignment. \|

| Poor GPS accuracy or denied permission \| Report location may be
  missing or imprecise. \| Provide manual map point selection and
  explain location permission. \|

| False, incomplete or duplicate submissions \| The report dataset may
  be noisy. \| Validate fields, flag possible duplicates and require
  administrator review. \|

| Limited internet connectivity \| Users may be unable to submit or
  retrieve reports. \| Optimise the responsive web experience and keep
  payloads modest; offline submission remains out of scope. \|

| Supabase service quotas or pricing \| Storage, database or hosting
  limits may affect operation. \| Check current plan limits and document
  expected usage; do not assume all services are unlimited or zero-cost.
  \|

| Map tile provider limits or terms \| Map tiles may be throttled or
  unavailable. \| Select a suitable provider and comply with attribution
  and usage terms. \|

| Unauthorised access \| Private user or administrative data may be
  exposed. \| Use server-side role checks, RLS, secure secrets and
  permission tests. \|

## 17.1 Assumptions

-   Users have access to an internet-enabled device and a supported
    browser.

-   Residents can provide an email address for account authentication.

-   The prototype is initially scoped to Lafia LGA.

-   Administrators are explicitly authorised by the system operator.

-   The application is a prototype for organising and visualising
    reports, not an emergency-response service.

# 18. Open Decisions

The following implementation decisions should be confirmed before or
during development. They do not change the defined project scope but
affect detailed design.

| Decision \| Recommended implementation baseline \|

| --- \| --- \|

| Report visibility \| Residents see their own reports; administrators
  see reports according to their role. Public access to individual
  report details should not be enabled by default. \|

| Initial review state \| New reports begin as pending review; the
  operational status begins as submitted. \|

| Map inclusion \| Use accepted/valid reports for the primary heatmap.
  Keep rejected and duplicate records out of the accepted-report density
  layer. \|

| Boundary source \| Identify and validate a suitable Lafia LGA / ward
  boundary dataset before enabling automatic area assignment. \|

| Image limits \| Set explicit allowed file types and maximum upload
  size based on Supabase Storage limits. \|

| Duplicate threshold \| Choose and document proximity, time-window and
  similarity thresholds; keep the result advisory. \|

| Status history \| Persist every status change with actor and
  timestamp. \|

# Appendix A --- MVP Definition

The minimum viable prototype is complete when a resident can
authenticate, submit a categorised report with a device-derived or
manually selected location, and view their own report; an administrator
can review the report, inspect possible-duplicate flags, update its
status and view accepted report concentrations on a Leaflet map with a
descriptive heatmap; and the principal workflows pass functional and
controlled spatial tests.

# Appendix B --- Product Constraints to Preserve

-   Do not describe the system as a government emergency-response
    platform.

-   Do not claim that the heatmap proves actual incident prevalence or
    predicts future risk.

-   Do not automatically delete or reject possible duplicates.

-   Do not claim verified ward assignment unless a reliable boundary
    dataset supports it.

-   Do not promise real-time map updates or offline reporting.

-   Do not treat the small requirements or usability samples as
    representative of all Lafia residents.
