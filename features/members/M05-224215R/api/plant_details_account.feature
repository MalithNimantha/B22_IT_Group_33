@M05 @api
Feature: M05 Plant Details, health and Client account API

  @M5_API_007
  Scenario: M5_API_007 - Verify guest can retrieve the plant name, category path and two-decimal price when requesting plant details without a token.
    Given the plant "M01 Fern Alpha" exists with price 12.5 and quantity 10
    And I have no token
    When I request the public details of that plant
    Then the response status is 200
    And the request succeeds with message "Plant retrieved successfully"
    And the plant details are name "M01 Fern Alpha", category "M01 Indoor > M01 Ferns" and price 12.50

  @M5_API_008
  Scenario: M5_API_008 - Verify guest receives a plant-not-found error when requesting the details of a nonexistent plant ID.
    Given I have no token
    When I send a GET request to "/api/client/public/plants/999999"
    Then the response status is 404
    And the request fails with message "Plant not found" and no data

  @M5_API_009
  Scenario: M5_API_009 - Verify guest can retrieve the out-of-stock status without an available quantity when requesting a plant with quantity 0.
    Given the plant "M01 Fern Zero" exists with price 9 and quantity 0
    When I request the public details of that plant
    Then the response status is 200
    And the stock status is "OUT_OF_STOCK" with label "Out of Stock"
    And the plant cannot be bought and no available quantity is shown

  @M5_API_010
  Scenario: M5_API_010 - Verify guest can retrieve the low-stock status with the exact quantity when requesting a plant with quantity 4.
    Given the plant "M01 Fern Four" exists with price 9 and quantity 4
    When I request the public details of that plant
    Then the response status is 200
    And the stock status is "LOW_STOCK" with label "Only 4 left"
    And the plant can be bought and the available quantity is 4

  @M5_API_011
  Scenario: M5_API_011 - Verify guest can retrieve the in-stock status without the exact quantity when requesting a plant with quantity 5.
    Given the plant "M01 Fern Five" exists with price 9 and quantity 5
    When I request the public details of that plant
    Then the response status is 200
    And the stock status is "IN_STOCK" with label "In Stock"
    And the plant can be bought and no available quantity is shown

  @M5_API_012
  Scenario: M5_API_012 - Verify guest can retrieve plant details when sending an invalid token to the public plant details endpoint.
    Given the plant "M01 Fern Alpha" exists with price 12.5 and quantity 10
    And I have an invalid token
    When I request the public details of that plant
    Then the response status is 200
    And the plant name in the response is "M01 Fern Alpha"

  @M5_API_013
  Scenario: M5_API_013 - Verify guest can retrieve the application health status when requesting the health endpoint without a token.
    Given I have no token
    When I send a GET request to "/api/health"
    Then the response status is 200
    And the request succeeds with message "Application is running"
    And the application and database are "UP"

  @M5_API_014
  Scenario: M5_API_014 - Verify guest is denied access when requesting the Client account endpoint without a token.
    Given I have no token
    When I send a GET request to "/api/client/me"
    Then the response status is 401
    And the request fails with message "Authentication required" and no data

  @M5_API_015
  Scenario: M5_API_015 - Verify admin is denied access when requesting the Client account endpoint with an Admin token.
    Given I have an "admin" token
    When I send a GET request to "/api/client/me"
    Then the response status is 403
    And the request fails with message "You do not have permission to access this resource" and no data
