@catalog @api @pagination_search
Feature: Public plant catalog paging and search API
  Guests can page and search the public plant catalog.

  @M06-API-008
  Scenario: Return the first twelve plants in name order by default
    Given the isolated catalog has these plants
      | mainCategory | subCategory | name         | price | quantity |
      | Indoor       | Ferns       | M06 Plant 01 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 02 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 03 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 04 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 05 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 06 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 07 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 08 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 09 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 10 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 11 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 12 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 13 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 14 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 15 | 10.00 | 5        |
    When I request the default public plant catalog
    Then the public catalog API returns page 1 of 15 plants with size 12
    And the public catalog API contains these plants in order
      | M06 Plant 01 |
      | M06 Plant 02 |
      | M06 Plant 03 |
      | M06 Plant 04 |
      | M06 Plant 05 |
      | M06 Plant 06 |
      | M06 Plant 07 |
      | M06 Plant 08 |
      | M06 Plant 09 |
      | M06 Plant 10 |
      | M06 Plant 11 |
      | M06 Plant 12 |

  @M06-API-009
  Scenario: Return the three remaining plants on page two
    Given the isolated catalog has these plants
      | mainCategory | subCategory | name         | price | quantity |
      | Indoor       | Ferns       | M06 Plant 01 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 02 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 03 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 04 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 05 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 06 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 07 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 08 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 09 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 10 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 11 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 12 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 13 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 14 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 15 | 10.00 | 5        |
    When I request public catalog page 1 and then page 2
    Then the public catalog API returns page 2 with only these plants
      | M06 Plant 13 |
      | M06 Plant 14 |
      | M06 Plant 15 |
    And no plant ID repeats between the requested catalog pages

  @M06-API-010
  Scenario: Search catalog plants by a case-insensitive partial name
    Given the isolated catalog has these plants
      | mainCategory | subCategory | name        | price | quantity |
      | Indoor       | Ferns       | Boston Fern | 10.00 | 5        |
      | Indoor       | Ferns       | Sword Fern  | 10.00 | 5        |
      | Indoor       | Ferns       | Aloe Vera   | 10.00 | 5        |
    When I search the public plant catalog for "FERN"
    Then the public catalog API contains exactly these plants
      | Boston Fern |
      | Sword Fern |

  @M06-API-011
  Scenario: Treat percent as a literal search character
    Given the isolated catalog has these plants
      | mainCategory | subCategory | name        | price | quantity |
      | Indoor       | Ferns       | Aloe Vera   | 10.00 | 5        |
      | Indoor       | Ferns       | Boston Fern | 10.00 | 5        |
    When I search the public plant catalog for "%"
    Then the public catalog API contains no plants

  @M06-API-014
  Scenario: Reject a catalog page number of zero
    When I request public catalog page 0
    Then the public catalog API returns status 400 with message "Page must be 1 or greater"
