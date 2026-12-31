@smoke @api
Feature: Read-only API smoke
  Scenario: Health endpoint responds
    When I request the health endpoint
    Then the health endpoint reports success
