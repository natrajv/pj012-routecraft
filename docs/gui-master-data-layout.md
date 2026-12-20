# Master Data Management Design Guidelines — Version 2.1

## Document control

| Attribute | Details |
|---|---|
| Document title | Master Data Management Design Guidelines |
| Document ID | GUI-MDM-001 |
| Current version | 2.1 |
| Document status | Approved |
| Document type | GUI design standard |
| Document owner | [Owner name] |
| Prepared by | [Author name] |
| Reviewed by | [Reviewer name] |
| Approved by | [Approver name] |
| Last updated | 20 December 2026 |
| Applicability | All web applications |
| Classification | Internal |

## Version history

| Version | Date | Change description | Author | Status |
|---|---|---|---|---|
| 1.0 | 20 Dec 2026 | Introduced list–details CRUD, responsive layouts, relationships, validation and accessibility. | — | Superseded |
| 2.0 | 20 Dec 2026 | Added dynamic attributes, contextual Back navigation, lifecycle rules, overrides, migration and a reusable screen specification. | — | Superseded |
| 2.1 | 20 Dec 2026 | Added document control, version history, numbering rules, maintenance guidance and a linked table of contents. Updated the Word header and footer. | — | Current |

## Version numbering convention

| Change | Example | When to use it |
|---|---|---|
| Major | 1.0 → 2.0 | Introduce a new design pattern or restructure the standard. |
| Minor | 2.0 → 2.1 | Extend existing guidance or add examples. |
| Patch | 2.1 → 2.1.1 | Correct wording, formatting or minor errors. |

## Table of contents

1. [Purpose and scope](#1-purpose-and-scope)
2. [Master data classification](#2-master-data-classification)
3. [Master data definition](#3-master-data-definition)
4. [Desktop list–details layout](#4-desktop-listdetails-layout)
5. [View, create, edit and delete](#5-view-create-edit-and-delete)
6. [Search, filters and selection](#6-search-filters-and-selection)
7. [Dynamic additional attributes](#7-dynamic-additional-attributes)
8. [Attribute groups and type management](#8-attribute-groups-and-type-management)
9. [Data entry controls and formatting](#9-data-entry-controls-and-formatting)
10. [Relationships and assignments](#10-relationships-and-assignments)
11. [Contextual Back navigation](#11-contextual-back-navigation)
12. [Breadcrumbs and navigation behaviour](#12-breadcrumbs-and-navigation-behaviour)
13. [Shared and context-specific attributes](#13-shared-and-context-specific-attributes)
14. [Default values and overrides](#14-default-values-and-overrides)
15. [Master data lifecycle management](#15-master-data-lifecycle-management)
16. [Delete, archive and dependency protection](#16-delete-archive-and-dependency-protection)
17. [Unsaved changes and state preservation](#17-unsaved-changes-and-state-preservation)
18. [Responsive and mobile layouts](#18-responsive-and-mobile-layouts)
19. [Empty, loading and error states](#19-empty-loading-and-error-states)
20. [Accessibility and visual consistency](#20-accessibility-and-visual-consistency)
21. [Data integrity and migration](#21-data-integrity-and-migration)
22. [Implementation verification checklist](#22-implementation-verification-checklist)
23. [Reusable master screen specification template](#23-reusable-master-screen-specification-template)

## Maintaining this standard

- Keep earlier entries in chronological order. Add a dated row describing each revision and identify its author when known.
- Mark only the latest version as current. Synchronise both editions, the control table, version metadata and Word footer.
- Check section links and page references after editing. Reuse this control format for related design standards.

## 1. Purpose and scope

Use this guide when a web application manages shared records. Start with the [screen specification](#23-reusable-master-screen-specification-template), choose the patterns that fit the record type, then turn the [verification checklist](#22-implementation-verification-checklist) into acceptance tests. The examples use products, suppliers and branches. The same decisions apply to other domains and technology stacks.

**Core principle** — Keep the list, the selected record and the user's task in context. On wide screens, show list and details together. On narrow screens, show one panel at a time and restore the list where the user left it.

## 2. Master data classification

Choose all patterns that apply. For example, a product can have type-specific fields, several suppliers and different prices at each branch.

| Pattern | Design question | Example |
|---|---|---|
| Simple | Which fields are common to every record? | Unit of measure |
| Typed | Which fields depend on a classification? | Electronics and furniture |
| Hierarchical | Which parent must exist before a child can be created? | Site and room |
| Relational | Which records can be linked, and how many? | Products and suppliers |
| System-managed | Which values are fixed by application behaviour? | Built-in processing modes with editable labels |
| Context-specific | Which values vary by branch, project or other context? | Selling price by branch |

## 3. Master data definition

Use one record type per screen. Before designing the layout, define the following for each type.

| Decision | Example for Products |
|---|---|
| What uniquely identifies a record? | Immutable product ID, with SKU and name for recognition |
| What helps people choose the right row? | Name, SKU, category and status |
| What can people search or filter by? | Name or SKU, category and status |
| What belongs in the details panel? | Identity, unit, price, status and assigned suppliers |
| Which fields are editable? | Name, category, unit and price. The server assigns the ID |
| Which relationships constrain changes? | Orders reference products. A referenced product may be archived if policy allows |
| Which actions are allowed? | Viewers can read. Editors can create and update. Deletion requires separate permission |

Keep the layout consistent even when actions differ. A system-defined list may allow only viewing and renaming. Never add a destructive action solely for visual consistency.

## 4. Desktop list–details layout

Place the breadcrumb and page heading above the panels. Keep the application header, global navigation and active workspace independent of record selection.

```text
+---------------------------------------------------------------------------+
| Menu    Application                                  Workspace [North v]  |
+--------------+------------------------------------------------------------+
| Dashboard    | Home > Master data > Products                              |
|              +------------------------------------------------------------+
| Master data  | Products                                    [+ Add product]|
|  > Products  |                                                            |
|    Suppliers | +--------------------+-----------------------------------+ |
|    Units     | | [Search name/SKU ] | Desk lamp           [Edit] [More] | |
|              | | [All categories v] | Active                            | |
| Reports      | | 2 of 48 products   |                                   | |
|              | |--------------------| Product ID    P-104               | |
|              | | > Desk lamp        | SKU           LMP-01              | |
|              | |   LMP-01 / Active  | Category      Lighting            | |
|              | |--------------------| Unit          Each                | |
|              | |   Floor lamp       | Price         USD 49.00           | |
|              | |   LMP-02 / Active  |-----------------------------------| |
|              | |                    | Suppliers (2)                     | |
|              | |                    | North Supply                  [>] | |
|              | |                    | East Supply                   [>] | |
|              | +--------------------+-----------------------------------+ |
+--------------+------------------------------------------------------------+
```

### Sizing and scrolling

- Start with **35% list and 65% details** of the available body width. Adjust for the information users need to compare.
- As a starting point, allow 18 rem for the list, 28 rem for details and 1 rem for the gap. Switch to one panel when the available body cannot fit both. Account for sidebars, zoom and translated labels.
- On desktop, let long lists and details scroll independently. Keep search and filters reachable. Keep Save and Cancel visible on long forms without covering fields or keyboard focus.
- On small screens, prefer a single page scroll. Avoid horizontal scrolling for ordinary fields and actions.

### Content hierarchy

1. **Page heading** identifies the record type. Put one primary Add action beside it when creation is allowed.
2. **List** contains search, filters, result count and compact selectable rows. Show the primary name first and enough secondary information to distinguish similar records.
3. **Details** starts with the selected record’s name, status and permitted actions. Group fields by task. Put related records below the essential fields.
4. **Destructive actions** belong in the details panel, separated from routine actions. A clearly labelled More menu can hold infrequent actions such as Delete.

## 5. View, create, edit and delete

Use the same details area for all three modes. Keep field order and terminology consistent. Show readable values in view mode and labelled controls in forms.

```text
VIEW                         CREATE                       EDIT
Desk lamp        [Edit]      Add product                  Edit product
ID       P-104               ID       Assigned on save    ID       P-104
Name     Desk lamp           Name *   [              ]    Name *   [Desk lamp     ]
Category Lighting            Category [Select...    v]    Category [Lighting     v]
Price    USD 49.00           Price    [          ] USD    Price    [49.00     ] USD

Suppliers (2)                Suppliers [Choose...]        Suppliers [2 selected]
North Supply
East Supply                  [Cancel] [Save]              [Cancel] [Save]
```

| Event | Expected behaviour |
|---|---|
| Open a list | Restore a valid requested selection. Otherwise select the first visible record on desktop and show the list on mobile. |
| Select a row | Highlight it, update details and leave the list scroll position unchanged. Selection alone never switches the active account, project or workspace. |
| Add | Remember the previous selection and open a blank form. Prefill a parent only when the context makes it unambiguous. |
| Edit | Load the selected record into a draft. Keep generated identifiers read-only. |
| Save | Validate, prevent duplicate submission and wait for server confirmation. Refresh affected rows, details, counts and relationships. Select the saved record by its returned ID. |
| Cancel | Discard the draft and restore the previous selection and list context. Ask for confirmation if changes would be lost. |
| Change record, filter, section or workspace during editing | If the draft has changes, offer **Keep editing** and **Discard changes** before leaving. Keeping the draft must also undo the attempted navigation or filter change. |
| Delete | Check dependencies, confirm the target and restore a valid selection as described in [Section 16](#16-delete-archive-and-dependency-protection). |
| Save fails | Retain the draft. Explain the error near the affected field or form and allow correction or retry. |

**When the saved record no longer matches the filters**, keep the filters and explain why the record is absent. Offer **Show saved record** to clear only the conflicting filters and reveal it. Never silently display details for a different record under a highlight.

## 6. Search, filters and selection

- Search by the fields users know. Name them in the search label, for example “Search by name or SKU”. Provide a clear action.
- Show the matching count and total when known. Keep an explicit sort order with a stable tie-breaker. For large datasets, search and paginate on the server.
- Combine independent filters such as type and supplier with the search query. Show all active filters and support clearing them individually or together.
- Retain the selected ID if it still matches. Otherwise select the first match on desktop or clear details when no results remain.
- Preserve the search text, filters, sort order, page or cursor, selected ID and scroll position per record type and workspace. Recheck permissions and availability when restoring state.
- Ignore late responses from earlier searches or selections. The details heading, fields and action targets must always refer to the same record.

## 7. Dynamic additional attributes

Keep identity, name, type and status in a stable position. Put the type selector before the fields it controls. Show the applicable groups immediately in Add and Edit, and use the same labels, units and order in Details.

| Field | Electronics | Furniture | Food | Clothing |
|---|---|---|---|---|
| ID, name, type, description | Yes | Yes | Yes | Yes |
| Warranty and voltage | Yes | — | — | — |
| Material and colour | — | Yes | — | Yes |
| Dimensions | — | Yes | — | — |
| Storage temperature | — | — | Yes | — |
| Size | — | — | — | Yes |

```text
Master data > Products > Add product

Products                   Add product
[Search by name or SKU]    Basic information
[All types           v]    Name *          [Desk lamp         ]
                           Product type *  [Electronics      v]
> Desk lamp
  LMP-01                   Electrical specifications
  Office chair             Voltage         [230       ] V
  CHR-02                   Warranty        [24        ] months

                           Notes           [                  ]
                                           [Cancel] [Save]
```

### Switching types without losing work

1. Determine which groups the proposed type adds, retains and hides. Keep shared values and the current draft intact while the user decides.
2. If populated fields would disappear, name the affected groups and explain what will happen to saved and unsaved values. Offer **Keep current type** and **Change type**.
3. On cancellation, restore the prior selection, visible fields, errors and focus. On confirmation, show the new groups and remove hidden controls from keyboard navigation, required-field checks and submission.
4. Keep saved values for inactive groups by default. Restore them when the type becomes applicable again. Keep unsaved values in the current draft until Save or Cancel. Explain that saving commits only the active fields. If policy requires deletion, disclose that separately and require confirmation before deleting.
5. On Save, resolve the selected type on the server, validate applicable fields and ignore or reject inactive updates. Merge changes without erasing dormant values. In read-only Details, omit inactive groups and optional groups with no values. A numeric zero counts as populated.

**Example warning**

> Switching to Furniture hides Voltage and Warranty. Previously saved values will be kept. Unsaved changes to these fields will be lost if you save as Furniture.

## 8. Attribute groups and type management

A **type** classifies a record. An **attribute group** describes a reusable set of fields. Map types to groups using stable identifiers so renaming a type leaves the rules intact.

```text
Laptop  ──┐
Desktop ──┴── Electrical specifications + Warranty
Chair   ──┐
Table   ──┴── Materials + Dimensions
```

Use predefined groups when the field definitions are stable. Provide a configurable field editor only when administrators need to change definitions. In that case, preview the resulting form, check existing data for conflicts and document how field changes take effect.

| Field definition | Example |
|---|---|
| Stable ID, display name and group | warranty_months, Warranty, Warranty terms |
| Data type and control | Integer, numeric input |
| Applies when | The selected type includes Warranty terms |
| Required, default and read-only rules | Optional, blank by default, editable by product managers |
| Unit, precision and validation | Months, whole numbers, zero or greater |
| Display order and help text | Second field, “Enter 0 for no warranty” |
| Status | Active for new records |

Manage types through the same list–details pattern. Show the name, status, applicable fields, usage count and **View related records** action. Define name uniqueness within the appropriate scope. Before changing a group, show how many records will be affected and how their existing values will be handled. Block deletion of referenced types and offer deactivation when supported.

## 9. Data entry controls and formatting

| Value | Suggested control | Display and validation |
|---|---|---|
| Identifier | Read-only text | Preserve leading zeros and allow copying |
| Short or long text | Text input or multiline area | Preserve intentional line breaks. Show length limits |
| Master reference | Select or searchable picker | Show a recognisable label and distinguishing ID. Store the ID |
| Boolean | Checkbox or switch | Use explicit states. Allow an unknown value separately if needed |
| Integer or decimal | Numeric input | Define allowed signs, range, precision and rounding |
| Currency | Amount and currency code | Show the basis, such as INR per room per night. Use decimal or minor-unit storage |
| Percentage or measurement | Number with a visible unit | State the stored scale and unit. For example, elevation in metres (m) with up to two decimal places |
| Rating and count | Two numeric inputs | Define the rating scale. Accept a non-negative integer count. Keep missing values distinct from zero |
| Date or date and time | Date or datetime picker | State the time zone or local-time convention. Validate related start and end values together |
| Email or telephone | Email or telephone input | Preserve international prefixes. Offer explicit mail and call actions |
| External URL | URL input with Open action | Validate allowed schemes and destination. Label links that open a new tab |
| Multiple references | Searchable groups of checkboxes | Show selected counts, including hidden selections |

Format saved values for the user's locale. Keep storage units unambiguous and include units in accessible labels. Use examples or help text for unfamiliar formats. Treat user-entered notes as plain text unless the application explicitly supports formatted content.

## 10. Relationships and assignments

Show relationship counts in view mode and reveal full lists on demand. A related-record link should open the correct filtered list and provide a route back to the originating record.

For hierarchical assignments, group children under their parent and show what will be saved.

```text
Assign locations
[Search sites or rooms                    ]

v [x] North site
      [x] Room 101
      [ ] Room 102
v [x] South site
      [x] Room 201
> [ ] West site

2 sites and 2 rooms selected
                         [Cancel] [Save]
```

- If a child requires its parent, selecting the child can select the parent automatically. Make the change visible.
- If a parent can exist independently, selecting it should not automatically assign every child. Provide a separate **Select all children** action if useful.
- Confirm removal of dependent selections when clearing a parent. Include the affected count, even when children are hidden by search.
- Filtering, expanding or collapsing a group must preserve selections. Validate relationship rules on the server.

## 11. Contextual Back navigation

When a user opens a related list from a record, put a **Back to [source]** action beside the destination heading. Name the source explicitly. A filter alone does not establish where the user came from.

```text
SUPPLIER DETAILS
Master data > Suppliers > North Supply
North Supply (S-23)                       [Edit]
Products (12)                     [View products]
                         |
                         v
RELATED PRODUCTS
Master data > Suppliers > North Supply > Products
[← Back to suppliers]  Products      [Add product]
[Supplier: North Supply v]  [Search name or SKU]
Desk lamp     LMP-01
Floor lamp    LMP-02
```

| Entry or event | Expected behaviour |
|---|---|
| Open View products from North Supply | Capture the supplier context and filter Products by supplier ID. |
| Open Products directly from the sidebar, dashboard or a shared link without an origin | Omit the contextual Back action. Keep normal navigation available. |
| Change the supplier filter, clear search, or find no matches | Keep the original return destination. Clearly show the current filter. |
| Create, edit or delete a product | Keep the return action available after the operation. |
| Open another related screen | Capture the immediate origin at each level. Return one level at a time. |
| Return with a changed draft | Apply the [unsaved-change rules](#17-unsaved-changes-and-state-preservation) before leaving. |
| Source was deleted or access changed | Explain that the record is unavailable. Open the permitted source list or another safe destination. Never reveal inaccessible details. |

### What to restore

Capture the source module, workspace, record ID, mode, search, filters, sort, page or cursor, list and details scroll positions, expanded groups and focus target. Keep this state separate from the destination's filters. Use known application destinations for return navigation.

On return, recheck access, reload the source record and refresh related counts. Restore the list settings and selected ID, then restore scroll and focus after rendering. Prefer the source action as the focus target. If rows moved, use the record ID to find the correct row. On mobile, return directly to the originating record's details.

**Nested example** — Suppliers → North Supply → Products → Desk lamp → Orders. From Orders, **Back to products** restores Desk lamp. From Products, **Back to suppliers** restores North Supply with its current product count.

## 12. Breadcrumbs and navigation behaviour

| Control | Purpose | Example |
|---|---|---|
| Sidebar | Change module or master | Open Products independently |
| Breadcrumb | Move to a logical ancestor | Products opens its list |
| Contextual Back | Restore the originating master and selection | Back to suppliers returns to North Supply |
| Back to list | Switch from details to the current list on a narrow screen | Back to products shows the filtered product list |
| Cancel | Leave the current draft and restore the prior view | Cancel Edit returns to Desk lamp |
| Browser Back | Traverse supported history entries | Return to the previous route |
| Close | Dismiss a dialog or overlay | Close a dependency explanation |

Keep breadcrumbs visible when the sidebar collapses. Mark the current item as non-interactive and expose actionable ancestors. Show a parent record in the trail only while it describes the current view. If users remove the supplier filter, shorten the trail to **Master data › Products** while keeping **Back to suppliers** available.

## 13. Shared and context-specific attributes

Ask whether changing a value for one branch, project or trip should affect every other context. Store shared facts on the master. Store contextual facts against the relationship, identified by both the master ID and context ID. Use a separate record if multiple events can occur for the same pair.

```text
Desk lamp (P-104)                              [Edit]
Shared information
  Manufacturer       North Lighting
  Base price         USD 49.00

Branch pricing
  Branch             [North                       v]
  Default price      USD 49.00
  Price override     [52.00                    ] USD
  Effective price    USD 52.00 (branch override)
  [Reset to default]                 [Cancel] [Save]
```

- Offer only linked contexts the user can access. Label the selector and keep it independent of the application's active workspace.
- When no context is linked, explain how to link one. Allow the shared record to be saved independently when business rules permit.
- Show the selected context in both Edit and Details. When switching, protect changed contextual fields and preserve unrelated shared edits.
- Validate membership and edit permissions again on save. Before unlinking a context, explain which associated values will be removed, retained or archived.

## 14. Default values and overrides

Define whether a default is copied once at creation or inherited until overridden. For inherited values, show the effective value and its source.

| Base price | Branch override | Effective price |
|---|---|---|
| USD 49.00 | Blank | USD 49.00 from the master |
| USD 49.00 | USD 52.00 | USD 52.00 from the branch |
| USD 49.00 | USD 0.00 | USD 0.00 from the branch, if free items are allowed |
| Blank | Blank | Not set |

**Reset to default** clears the override in the draft. Preview the resulting value before Save. Cancel restores the stored override. A change to the master updates inheriting contexts only. Define a separate snapshot policy for historical transactions that must retain the original price.

## 15. Master data lifecycle management

Use the states the business needs. Document which transitions are reversible and which roles can perform them.

| Action | Expected behaviour |
|---|---|
| Create | Assign a stable ID and the appropriate starting status. |
| Rename | Update labels without breaking references or changing field rules. |
| Deactivate | Exclude from new selections. Keep existing assignments readable and labelled Inactive. Allow unrelated edits without forcing reassignment. |
| Reactivate | Recheck eligibility and uniqueness before restoring availability. |
| Archive | Preserve required history and provide a way to inspect archived records where permitted. |
| Change type or group | Preview affected records, field visibility, new requirements and potential data loss. |

## 16. Delete, archive and dependency protection

Choose Delete, Archive or Deactivate according to the record’s lifecycle. Explain the actual effect. Use a confirmation dialog for irreversible actions and identify the record by name and stable ID.

```text
+---------------------------------------+   +---------------------------------------+
| Delete product?                       |   | Cannot delete product                 |
|                                       |   |                                       |
| Desk lamp (P-104) will be permanently |   | Desk lamp (P-104) is referenced by    |
| deleted. This cannot be undone.       |   | 3 open orders.                        |
|                                       |   |                                       |
|             [Cancel] [Delete product] |   |              [View orders] [Close]    |
+---------------------------------------+   +---------------------------------------+
```

Validate permissions and dependencies again on the server. Never remove related records implicitly. If deletion fails, keep the record selected and show an actionable reason. After success, select the next visible row, then the previous row if necessary. Show the empty state if no rows remain.

## 17. Unsaved changes and state preservation

Detect changes by comparing editable values with the last loaded or saved values. Browsing tabs, expanding sections or selecting an unchanged context should not trigger a warning.

```text
Discard changes to Desk lamp (P-104)?
Your unsaved changes to the North branch price will be lost.

                  [Keep editing] [Discard changes]
```

1. Apply one consistent check before row changes, contextual Back, breadcrumbs, sidebar navigation, Cancel, filter changes that hide the edited row and workspace switches.
2. **Keep editing** cancels navigation and restores the prior selector, visible controls, in-progress values and focus.
3. **Discard changes** discards only the scope named in the message, then completes the requested action once. For a context switch, keep shared edits intact.
4. If the application offers **Save and continue**, navigate only after successful validation and persistence. Prevent double submission while saving.
5. If saving succeeds but refreshing fails, acknowledge the save and offer **Retry refresh**. Never repeat a confirmed create operation to refresh the list.

## 18. Responsive and mobile layouts

```text
LIST                            DETAILS                         EDIT
+---------------------------+   +---------------------------+   +---------------------------+
| Master data > Products    |   | Products > Desk lamp      |   | Products > Edit product   |
| Products            [Add] |   | < Back to products        |   | Edit product              |
| [Search name/SKU        ] |   |                           |   |                           |
| [Category v] [Status v]   |   | Desk lamp          [Edit] |   | Name *                    |
| 2 of 48 products          |   | P-104 / Active            |   | [Desk lamp              ] |
|---------------------------|   |                           |   | Category                  |
| Desk lamp               > |   | Category   Lighting       |   | [Lighting              v] |
| LMP-01 / Active           |   | Unit       Each           |   | Price (USD)               |
|---------------------------|   | Price      USD 49.00      |   | [49.00                  ] |
| Floor lamp              > |   |                           |   |                           |
| LMP-02 / Active           |   | Suppliers (2)           > |   |           [Cancel] [Save] |
+---------------------------+   +---------------------------+   +---------------------------+
```

- When a related list opens, keep **Back to suppliers** beside the Products heading. Within product details, **Back to products** restores the filtered product list. Let the actions wrap onto separate lines when needed.
- Show one panel at a time. Selecting a row opens details. Back restores the visible list position and focus to the originating row.
- Keep breadcrumbs consistent with the hierarchy. Make ancestors actionable and mark the current item with `aria-current="page"`. Use a distinct navigation label such as **Breadcrumb**.
- Support browser Back where routing permits. Apply the same unsaved-change guard to breadcrumbs, sidebar actions and in-app Back controls.
- When resizing or rotating the device, retain the current draft, selection and filters. Do not recreate a blank form.

## 19. Empty, loading and error states

| Situation | What the user sees and can do |
|---|---|
| No records exist | “No products yet.” Show **Add product** if permitted. |
| Search returns no results | “No products match your filters.” Offer **Clear filters**. |
| Loading details | Show a loading indicator in the details panel. Disable actions for the previous record. |
| List or details request fails | Show an error and **Retry** in the affected panel. Preserve working context. |
| Invalid input | Explain the correction beside the field and move focus to the first invalid field or error summary. |
| Record changed elsewhere | Preserve the draft. Explain the conflict and offer to review the latest version before resubmitting. |
| Record no longer available | Clear stale details, explain what changed and refresh the list. |
| No eligible types or contexts | Explain what is missing and link to the management screen when permitted. Keep unrelated fields usable. |
| Saved but refresh failed | Confirm the completed save and offer **Retry refresh**. |
| Read-only access | Show readable details and omit unauthorized actions. Explain temporarily blocked actions when helpful. |

## 20. Accessibility and visual consistency

- Use the application’s existing typography, spacing and colours. Mark the selected row with a visible indicator as well as colour.
- Use native links for destinations and buttons for actions. For ordinary lists, use a list of labelled controls. Use a semantic table when users need to compare aligned columns.
- Provide visible keyboard focus and accessible names for icon-only controls. Keep all actions operable by keyboard.
- On mobile, move focus to the newly opened heading. After closing a dialog, restore focus to its trigger or the next logical control if the trigger was removed.
- Label inputs persistently. Identify required fields and units, associate validation messages with fields and announce save results without moving focus unexpectedly.
- Use a fieldset and legend for related inputs. Announce newly available groups without stealing focus from the type selector. Exclude hidden fields from the tab order and error summary.
- Test long names, duplicate names, translated text, larger fonts and zoom. Keep important identifiers and actions available when text wraps.

## 21. Data integrity and migration

When adding a type, required field or relationship to an existing master, define how old records will behave before releasing the new form.

| Stage | Guideline |
|---|---|
| Inspect | Count missing and invalid values, duplicates and broken references. Identify affected reports and integrations. |
| Map | Document default mappings. If a type cannot be inferred reliably, use an agreed fallback such as Other or flag the record for review. |
| Prepare | Test the upgrade on representative legacy data. Establish a recovery point and a rollback or restore procedure. |
| Upgrade | Preserve IDs, relationships, existing values and user-customised labels. Seed by stable ID and track completed migrations. Avoid recreating intentionally removed defaults. |
| Verify | Compare counts and references before and after. Reopen old records, edit unrelated fields and verify saved relationships. Running the migration again should make no further changes. |
| Recover | If validation fails, stop the upgrade, roll back incomplete writes or restore the recovery point. Record affected IDs and correct the mapping before retrying. |

Treat the server as the authority for permissions, valid type IDs, applicable attributes, relationship constraints and version conflicts. Save dependent changes together when a partial update would leave inconsistent data.

## 22. Implementation verification checklist

Use these checks for each record type and each supported permission level. Mark unsupported operations as not applicable.

| Scenario | Pass condition |
|---|---|
| Initial load and rapid selection | The selected row, details and actions stay synchronized, even when responses arrive out of order. |
| Search, filter and restore | Counts are correct. Returning from details restores filters, position and focus. |
| Create and edit | Save updates the intended record once. Cancel leaves stored data unchanged. |
| Unsaved changes | Keeping edits preserves the draft across attempted navigation. Discarding returns to the intended destination. |
| Relationships | Hidden selections survive filtering. Parent and child rules remain valid. |
| Delete and archive | Confirmation identifies the correct target. Blocked actions explain why. The next selection is predictable. |
| Empty and failed requests | Each state offers an appropriate recovery action without losing valid input. |
| Permissions | Restricted actions are unavailable in the UI and rejected by the server. |
| Responsive behaviour | Test wide and narrow layouts, sidebar changes, rotation and zoom. Forms and actions remain usable. |
| Keyboard and assistive technology | A user can find, select, edit, save and return to a record with clear focus and feedback. |
| Dynamic fields | Switch types, cancel the change, then confirm and switch back. Common values persist, hidden fields do not block Save and retained values reappear. |
| Type lifecycle | Deactivating a referenced type preserves old assignments and removes it from new choices. Renaming leaves relationships intact. |
| Contextual Back | Compare direct and related entry. Change filters and add or delete a related record. Return restores the source and refreshed counts, including when the related list is empty. |
| Multiple levels | Return one level at a time. A missing or inaccessible source produces a safe fallback. |
| Context isolation | Save different values for two branches, reload and verify each independently. Cancelling a context switch keeps the draft. |
| Defaults and overrides | Test blank, zero, non-zero and reset. Changing a shared default affects only inheriting contexts. |
| Units and precision | Valid boundaries round-trip in the declared units. Unsupported precision and invalid date ranges receive specific errors. |
| Refresh failure | Retry after a confirmed save reloads the data without creating a duplicate. |
| Migration | Upgrade representative older data twice. Verify stable IDs, relationships, customised defaults and unchanged record counts on the second run. |

For each new application, document any exceptions alongside its business rules. Keep the common interaction model consistent across master data screens.

## 23. Reusable master screen specification template

Copy this template for each master. Replace the bracketed prompts and remove inapplicable rows. Give every exception a business reason.

```markdown
### [Master name]

- Module and business purpose — [where it belongs and what users do]
- Classification — [simple, typed, hierarchical, relational, system-managed, contextual]
- Roles and permitted actions — [view, create, edit, deactivate, delete]
- Identity and uniqueness — [stable ID, visible code, uniqueness scope]
- Lifecycle — [states, transitions, historical references]

#### Fields and groups

| Field ID and label | Type and control | Applies when | Required and default | Unit and precision | Validation and permissions |
|---|---|---|---|---|---|
| [ID, label] | [type, control] | [common or group] | [rule] | [unit] | [constraints] |

- Type-to-group mapping — [type IDs, group IDs, display order]
- Changing type — [warning, hidden values, validation and retention]
- Context-specific values — [context ID, defaults, overrides and reset behaviour]

#### Layout and navigation

- List — [primary and secondary labels, counts, initial selection]
- Search, filters and sorting — [fields, combinations, default order, pagination]
- Details — [sections, order, related counts, available actions]
- Parent and related masters — [cardinality, required links, assignment rules]
- Related actions — [source action, destination filter, Back label and restored state]
- Breadcrumbs — [direct entry, related entry, Add and Edit paths]
- Mobile — [list, details, Back targets, scroll and focus restoration]
- Accessibility — [keyboard flow, labels and change announcements]

#### Data protection and recovery

- Unsaved changes — [triggers, choices and scope of discard]
- Deletion and unlinking — [dependencies, confirmation and blocked actions]
- Empty, loading and error states — [message and recovery action]
- Migration — [legacy mapping, seed policy, checks and recovery procedure]

#### Acceptance criteria

| Given | When | Then |
|---|---|---|
| [Starting record, role and context] | [User action] | [Visible result and persisted state] |
```

**Example acceptance criterion** — Given North Supply is selected on page 3 of a filtered Suppliers list, when the user opens its Products, adds one linked product and chooses **Back to suppliers**, the original supplier is selected, the list settings and focus are restored, and the product count has increased by one.
