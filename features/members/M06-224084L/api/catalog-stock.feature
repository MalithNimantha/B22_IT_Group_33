@catalog @api @stock
Feature: Public plant catalog stock privacy
  Guests see whether a plant is available but do not see its exact stock when five or more units are available.

  @M06-API-015
  Scenario: Do not expose exact stock when five units are available
    Given the isolated catalog has these plants
      | mainCategory | subCategory | name      | price | quantity |
      | Indoor       | Ferns       | Aloe Vera | 10.00 | 5        |
    When I search the public plant catalog for "Aloe Vera"
    Then the public catalog API reports "Aloe Vera" as in stock and purchasable without an exact quantity
