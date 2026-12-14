# language: en
Feature: Database block on a page
  As a workspace member reading a page
  I want to see and edit an object's records inside the block
  So that the page works as a small database view

  Background:
    Given a page with a database block over "Opportunities"
    And the signed-in user can read and write "Opportunities"

  Scenario: See the table with its records and columns
    When the user opens the page
    Then the block shows a real table with column headers
    And each row shows the record values under their columns
    And the table is announced with its name and headers

  Scenario: Create a record by typing in the new row
    When the user clicks the new row of the table
    And writes "Brand New Deal" in the first column
    And leaves the field
    And reloads the page
    Then a record named "Brand New Deal" is shown in the table

  Scenario: Edit a cell and see the saved value after reloading
    When the user edits the name of the first record to "Renamed Deal"
    And the save finishes without errors
    And reloads the page
    Then the first record shows "Renamed Deal"

  Scenario: A failed save shows a warning, restores the previous value and keeps the data intact
    Given the backend rejects the save of an edited cell
    When the user edits a cell and confirms it
    Then the block shows the "Couldn't save" warning
    And the cell shows its previous value again
    And no other record changed

  Scenario: Move a board card and see the change persisted
    Given the block is in board view grouped by "Stage"
    When the user moves the card "Design Partnership" to the "Proposal" column
    And reloads the page
    Then the card stays in the "Proposal" column

  Scenario: Open a shared view link without changing anyone else's active view
    Given a saved view "Por etapa" in board view
    And the stored active view of the block is "View 1"
    When another user opens the page link with "?v=<board view id>"
    Then the block shows the board grouped by "Stage" with that view's name
    And the stored active view is still "View 1"

  Scenario: A user without permission on the object is rejected by the backend
    Given a user with no access to "Opportunities" in this workspace
    When the user opens a page containing the database block
    Then the backend rejects the read of the object
    And the block shows a load error with a retry option
    And no record from another organization is shown

  Scenario: Insert a columns block with two equal columns from the slash menu and the plus menu
    Given an editable page
    When the user types "/" and chooses "Columns"
    Then a columns block with two columns appears
    When the user picks "Columns" from the "+" menu
    Then another columns block with two columns appears
    And each menu entry shows the "Columns" name and its real columns icon

  Scenario: Add and remove columns, keeping a minimum of two and a maximum of four
    Given a columns block with two columns on the page
    When the user presses "Insert column to the right" on the first column twice
    Then the block has four columns
    And the insert button is disabled
    When the user removes two columns
    Then the block has two columns
    And the remove button is disabled

  Scenario: Paragraph, list, image and database blocks live inside a column
    Given a page with a columns block
    When the user writes a paragraph in the left column
    And adds a list and an image in the right column
    And the save finishes without errors
    And reloads the page
    Then the text, the list and the image remain in their columns

  Scenario: On a 390 px phone the columns stack into a single column without losing content
    Given a page with a two-column block
    When the user opens the page at 390 px wide
    Then the columns are stacked one below the other
    And no text or block is lost

  Scenario: Toggle a foldable section with the keyboard and keep its state after reloading
    Given a page with a toggle block titled "Details"
    When the user focuses the arrow and presses Enter
    Then the toggle closes and announces "closed" to the screen reader
    And the "open" state is saved in the node by the autosave
    When the user reloads the page
    Then the toggle is still closed
    When the user presses Space on the arrow
    Then the toggle opens and announces "open"

  Scenario: Delete a columns, toggle or table of contents block like any other block
    Given a page with the three new blocks
    When the user deletes each block with its block handle menu
    And reloads the page
    Then none of the three blocks is shown

  Scenario: Table of contents lists h1, h2 and h3 in order and jumps to the heading on click
    Given a page with an h1, an h2 and an h3 and a table of contents block
    Then the index lists the three headings in order with indentation by level
    When the user clicks the h2 entry
    Then the page scrolls to that heading and puts the cursor there

  Scenario: Table of contents updates on its own when a heading changes
    Given a page with a table of contents block
    When the user adds a new h2 heading
    Then the index shows the new heading without reloading
    When the user renames that heading
    Then the index shows the new text without reloading
