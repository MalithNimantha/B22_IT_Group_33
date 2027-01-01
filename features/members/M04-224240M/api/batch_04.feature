@M04 @api
Feature: M04 Plant Management API

  Scenario: Admin authentication returns an access token
    Given M04 admin access is available
    When I authenticate as the M04 admin
    Then the M04 authentication response contains a token

  Scenario: Plant list requires admin authentication
    When I request the Plant Management list without authentication
    Then the M04 API response is unauthorized

  Scenario: Admin lists plants
    Given I have M04 admin access
    When I request the Plant Management list
    Then the M04 API response is successful
    And the M04 API response contains a plant list

  Scenario: Admin creates and reads a plant
    Given I have M04 admin access
    And I have a unique M04 plant fixture
    When I create the M04 plant through the API
    Then the M04 API response contains the created plant
    When I read the created M04 plant through the API
    Then the M04 API response contains the created plant

  Scenario: Admin updates a plant
    Given I have M04 admin access
    And I have a created M04 plant fixture
    When I update the M04 plant through the API
    Then the M04 API response contains the updated plant

  Scenario: Admin deletes a plant
    Given I have M04 admin access
    And I have a created M04 plant fixture
    When I delete the M04 plant through the API
    Then the M04 API response confirms deletion
    When I read the deleted M04 plant through the API
    Then the M04 API response reports the plant is missing

  Scenario: Plant creation rejects a missing name
    Given I have M04 admin access
    When I create a plant without a name through the API
    Then the M04 API response reports invalid input

  Scenario: Plant creation rejects a negative price
    Given I have M04 admin access
    When I create a plant with a negative price through the API
    Then the M04 API response reports invalid input

  Scenario: Plant creation rejects a negative quantity
    Given I have M04 admin access
    When I create a plant with a negative quantity through the API
    Then the M04 API response reports invalid input

  Scenario: Plant creation rejects a duplicate name
    Given I have a created M04 plant fixture
    When I create the M04 plant name a second time through the API
    Then the M04 API response reports a duplicate conflict

  Scenario: Plant search returns the matching plant
    Given I have M04 admin access
    And I have a created M04 plant fixture
    When I search plants for the M04 fixture
    Then the M04 API response contains the created plant

  @blocked @known-bug
  Scenario: Plant Management known bug regression
    Given the M04 Plant Management known bug details are not available
    Then this regression scenario remains blocked pending a confirmed defect
