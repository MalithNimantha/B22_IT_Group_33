@catalog @ui @filter_sort
Feature: Guest plant catalog filtering and sorting
  As a guest
  I want to filter catalog plants by category and sort them
  So that I can compare relevant plants

  @M06-UI-012
  Scenario: Filter catalog plants by a main category
    Given the isolated catalog has these plants
      | mainCategory | subCategory | name        | price | quantity |
      | Indoor       | Cactus      | Aloe Vera   | 10.00 | 5        |
      | Indoor       | Ferns       | Boston Fern | 10.00 | 5        |
      | Outdoor      | Flowers     | Hibiscus    | 10.00 | 5        |
    When I open the guest catalog
    And I select "All Indoor" from the catalog category filter
    Then the catalog displays these plant links in this order
      | Aloe Vera |
      | Boston Fern |
    And the catalog does not show the plant link "Hibiscus"

  @M06-UI-013
  Scenario: Sort catalog plants by ascending price
    Given the isolated catalog has these plants
      | mainCategory | subCategory | name        | price   | quantity |
      | Indoor       | Ferns       | Cactus Mini | 450.00  | 5        |
      | Indoor       | Ferns       | Aloe Vera   | 950.00  | 5        |
      | Indoor       | Ferns       | Monstera    | 1800.00 | 5        |
    When I open the guest catalog
    And I select "Price (low to high)" from the catalog sort filter
    Then the catalog displays these plant links in this order
      | Cactus Mini |
      | Aloe Vera |
      | Monstera |
