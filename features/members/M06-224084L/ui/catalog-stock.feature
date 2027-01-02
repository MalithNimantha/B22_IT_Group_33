@catalog @ui @stock
Feature: Guest catalog stock display
  As a guest
  I want accurate stock information
  So that I know whether a plant can be purchased

  @M06-UI-014
  Scenario: Show the low-stock badge and allow buying when four units remain
    Given the isolated catalog has these plants
      | mainCategory | subCategory | name       | price | quantity |
      | Indoor       | Ferns       | Jade Plant | 10.00 | 4        |
    When I open the guest catalog
    And I search the catalog for "Jade Plant"
    Then the catalog shows stock "Only 4 left" and an enabled Buy button

  @M06-UI-015 @BUG-M06-001
  Scenario: Show a zero-stock plant as unavailable
    Given the isolated catalog has these plants
      | mainCategory | subCategory | name       | price | quantity |
      | Indoor       | Ferns       | Sword Fern | 10.00 | 0        |
    When I open the guest catalog
    And I search the catalog for "Sword Fern"
    Then the catalog shows stock "Out of Stock" and a disabled Buy button
