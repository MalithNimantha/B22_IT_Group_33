@catalog @api @filter_sort
Feature: Public plant catalog filtering and sorting API
  Guests can filter catalog plants by category and sort them by price.

  @M06-API-012
  Scenario: Filter catalog plants by sub-category ID
    Given the isolated catalog has these plants
      | mainCategory | subCategory | name        | price | quantity |
      | Indoor       | Succulents  | Aloe Vera   | 10.00 | 5        |
      | Indoor       | Succulents  | Jade Plant  | 10.00 | 5        |
      | Indoor       | Ferns       | Boston Fern | 10.00 | 5        |
    When I request the public plant catalog for sub-category "Succulents"
    Then the public catalog API contains exactly these plants
      | Aloe Vera |
      | Jade Plant |
    And every returned plant belongs to sub-category "Succulents"

  @M06-API-013
  Scenario: Sort catalog plants by descending price
    Given the isolated catalog has these plants
      | mainCategory | subCategory | name        | price   | quantity |
      | Indoor       | Ferns       | Cactus Mini | 450.00  | 5        |
      | Indoor       | Ferns       | Aloe Vera   | 950.00  | 5        |
      | Indoor       | Ferns       | Monstera    | 1800.00 | 5        |
    When I request the public plant catalog sorted by descending price
    Then the public catalog API contains these plants in order
      | Monstera |
      | Aloe Vera |
      | Cactus Mini |
