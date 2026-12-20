# language: en
Feature: Create and edit a page end to end
  As a workspace member
  I want to create and edit a page with real blocks
  So that my content is saved and restored

  Background:
    Given the user is signed in to a workspace

  Scenario: Missing page objects show a readable in-page error
    Given the backend does not have the page or block objects
    When the user opens /pages or /pages/:pageId
    Then the page area shows a readable error with the missing object names
    And the app navigation stays usable

  Scenario: Missing comment and version objects do not crash the page
    Given the backend has page and block but not pageComment or pageVersion
    When the user opens a page
    Then the editor still loads
    And a readable notice lists the missing optional objects
    And comments and version history buttons are disabled

  Scenario: Create a page from the sidebar
    When the user clicks "New page" in the sidebar
    Then a new page appears in the list right away
    And the page is saved in the backend
    And the user is taken to the page editor

  Scenario: Back to pages and create page from the tree and slash menu
    Given a page is open
    When the user clicks "Back to pages" on mobile
    Then the page tree is shown
    When the user creates a page from the tree
    Then the new page opens without the global error screen
    When the user types "/" and chooses Page
    Then a new sub-page is created and opened without the global error screen

  Scenario: A failed save shows the real error
    Given the backend rejects the page creation
    When the user clicks "New page"
    Then an error message is shown
    And no fake page is added to the list

  Scenario: Load a page shows loading, empty and error states
    Given a page that exists in the backend
    When the user opens the page
    Then a loading state is shown while blocks load
    And an empty state is shown when the page has no blocks
    And an error state is shown when loading fails

  Scenario: Add blocks from the slash and plus menus
    Given an editable page
    When the user types "/" and chooses a block type
    Then the block is inserted
    When the user picks a block type from the "+" menu
    Then the block is inserted

  Scenario: Supported block types
    Given an editable page
    When the user inserts blocks
    Then paragraph, headings, lists, task lists, quote, divider, code and image blocks work

  Scenario: Block actions work
    Given an editable page with blocks
    When the user adds, deletes, moves or changes a block type
    Then the change is applied and saved

  Scenario: Autosave shows its state
    Given an editable page
    When the user types
    Then the status shows "saving"
    And then shows "saved"
    And shows an error when saving fails

  Scenario: Image block uploads a real image with caption
    Given an editable page
    When the user inserts an image block and selects a file
    Then the image uploads and is shown
    And a caption can be edited below it
    And the page can be reloaded with the image still there
    And a failed upload shows a real error

  Scenario: Code block keeps language and supports copy
    Given an editable page
    When the user inserts a code block and chooses TypeScript
    Then the code is saved with that language
    And the copy button copies the code

  Scenario: Version history saves and restores a snapshot
    Given an editable page
    When the page is saved
    Then a version is stored in the backend with date and author
    And the version list shows date and author
    And viewing a version opens it in read mode
    And restoring a version asks for confirmation
    And restoring creates a new version of the current state first

  Scenario: Comments can be created resolved and reopened
    Given a page with access
    When the user adds a comment to the page or a block
    Then the comment is saved with author and date
    And replies can be added in a thread
    And open comments are listed
    And a comment can be resolved and reopened
    And only users with page access can read or write comments

  Scenario: Slash menu groups blocks by section
    Given an editable page
    When the user types "/"
    Then sections Text, Lists, Media and Advanced are shown
    And navigation with arrows and Enter still works

  Scenario: Database shows colored select tags
    Given a database with a select field
    When the table view renders
    Then each value shows as a rounded tag with its color

  Scenario: Database board and gallery show select chips
    Given a database with a select field
    When viewed as board or gallery
    Then each card shows the select value as a colored chip

  Scenario: Page editor shows an AI chat panel
    Given a page is open
    When the user opens the AI chat panel
    Then the real Wilenny chat is shown

  Scenario: Database calendar week view supports time, duration and overlap
    Given a database in calendar view with a date-time field
    When two events overlap
    Then each event shows its real time and duration
    And the column width is split between them

  Scenario: Database calendar week view is an hourly grid
    Given a database in calendar view
    When the user switches to Week
    Then 24 hour rows and 7 day columns are shown
    And the current time is marked with a red line

  Scenario: Database calendar supports week view
    Given a database in calendar view
    When the user switches to Week
    Then seven day columns are shown with their events

  Scenario: Database calendar shows a side panel
    Given a database in calendar view
    Then the right panel shows Upcoming, Quick meetings and Shortcuts

  Scenario: Slash menu offers Notion-style blocks
    Given an editable page
    When the user types "/"
    Then text, headings, lists, quote, code, table, image and toggle are available
    And unimplemented blocks show a real "Próximamente" state

  Scenario: Read mode toggles editing off and on
    Given an editable page
    When the user turns on read mode
    Then the editor is read-only
    When the user turns off read mode
    Then the editor is editable again

  Scenario: Icon and cover can be changed
    Given an editable page
    When the user picks an icon or uploads a cover
    Then the page shows the new icon or cover
    And the change is saved in the backend