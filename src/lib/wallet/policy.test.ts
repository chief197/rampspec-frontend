import { validatePublicationRequest, WalletValidation } from "./policy";
import { describe, it, expect } from "vitest";

describe("validatePublicationRequest", () => {
  describe("valid inputs", () => {
    it("validates correct network and contract", () => {
      const result = validatePublicationRequest(
        "mainnet",
        "mainnet",
        "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
        "report:REP-2041"
      );

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it("accepts any testnet network", () => {
      const result = validatePublicationRequest(
        "testnet",
        "testnet",
        "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
        "report:REP-2041"
      );

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it("accepts contract IDs with uppercase letters and numbers", () => {
      const result = validatePublicationRequest(
        "testnet",
        "testnet",
        "C1234567890ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890ABCDEFG",
        "report:REP-2041"
      );

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it("accepts various payload formats", () => {
      const payloads = [
        "report:REP-2041",
        "commitment:HASH123",
        "signature:SIG456",
        "data:0x123abc",
      ];

      payloads.forEach((payload) => {
        const result = validatePublicationRequest(
          "testnet",
          "testnet",
          "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
          payload
        );

        expect(result.valid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });
    });
  });

  describe("invalid network", () => {
    it("rejects mismatched network", () => {
      const result = validatePublicationRequest(
        "mainnet",
        "testnet",
        "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
        "report:REP-2041"
      );

      expect(result.valid).toBe(false);
      expect(result.errors).toContain("Wallet network does not match the selected deployment.");
    });

    it("rejects different network values", () => {
      const result = validatePublicationRequest(
        "staging",
        "production",
        "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
        "report:REP-2041"
      );

      expect(result.valid).toBe(false);
      expect(result.errors).toContain("Wallet network does not match the selected deployment.");
    });

    it("is case-sensitive for network mismatch", () => {
      const result = validatePublicationRequest(
        "Testnet",
        "testnet",
        "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
        "report:REP-2041"
      );

      expect(result.valid).toBe(false);
      expect(result.errors).toContain("Wallet network does not match the selected deployment.");
    });
  });

  describe("invalid contract identifier", () => {
    it("rejects contract ID without leading C", () => {
      const result = validatePublicationRequest(
        "testnet",
        "testnet",
        "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
        "report:REP-2041"
      );

      expect(result.valid).toBe(false);
      expect(result.errors).toContain("Contract identifier is invalid.");
    });

    it("rejects contract ID that is too short", () => {
      const result = validatePublicationRequest(
        "testnet",
        "testnet",
        "CAAAAA",
        "report:REP-2041"
      );

      expect(result.valid).toBe(false);
      expect(result.errors).toContain("Contract identifier is invalid.");
    });

    it("rejects contract ID that is too long", () => {
      const result = validatePublicationRequest(
        "testnet",
        "testnet",
        "C" + "A".repeat(56),
        "report:REP-2041"
      );

      expect(result.valid).toBe(false);
      expect(result.errors).toContain("Contract identifier is invalid.");
    });

    it("rejects contract ID with lowercase letters", () => {
      const result = validatePublicationRequest(
        "testnet",
        "testnet",
        "Caaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "report:REP-2041"
      );

      expect(result.valid).toBe(false);
      expect(result.errors).toContain("Contract identifier is invalid.");
    });

    it("rejects contract ID with invalid characters", () => {
      const result = validatePublicationRequest(
        "testnet",
        "testnet",
        "C@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@",
        "report:REP-2041"
      );

      expect(result.valid).toBe(false);
      expect(result.errors).toContain("Contract identifier is invalid.");
    });

    it("rejects contract ID with spaces", () => {
      const result = validatePublicationRequest(
        "testnet",
        "testnet",
        "C AAA AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
        "report:REP-2041"
      );

      expect(result.valid).toBe(false);
      expect(result.errors).toContain("Contract identifier is invalid.");
    });
  });

  describe("invalid payload", () => {
    it("rejects empty payload", () => {
      const result = validatePublicationRequest(
        "testnet",
        "testnet",
        "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
        ""
      );

      expect(result.valid).toBe(false);
      expect(result.errors).toContain("Signing payload is empty.");
    });

    it("rejects whitespace-only payload", () => {
      const result = validatePublicationRequest(
        "testnet",
        "testnet",
        "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
        "   \t\n  "
      );

      expect(result.valid).toBe(false);
      expect(result.errors).toContain("Signing payload is empty.");
    });
  });

  describe("multiple errors", () => {
    it("returns all errors when multiple validations fail", () => {
      const result = validatePublicationRequest(
        "mainnet",
        "testnet",
        "INVALID",
        ""
      );

      expect(result.valid).toBe(false);
      expect(result.errors).toHaveLength(3);
      expect(result.errors).toContain("Wallet network does not match the selected deployment.");
      expect(result.errors).toContain("Contract identifier is invalid.");
      expect(result.errors).toContain("Signing payload is empty.");
    });

    it("returns network and contract errors together", () => {
      const result = validatePublicationRequest(
        "production",
        "testnet",
        "BAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
        "report:REP-2041"
      );

      expect(result.valid).toBe(false);
      expect(result.errors).toHaveLength(2);
      expect(result.errors).toContain("Wallet network does not match the selected deployment.");
      expect(result.errors).toContain("Contract identifier is invalid.");
    });
  });

  describe("boundary cases", () => {
    it("accepts contract ID with exactly 56 characters (C + 55 alphanumeric)", () => {
      const validId = "C" + "A".repeat(55);
      const result = validatePublicationRequest(
        "testnet",
        "testnet",
        validId,
        "report:REP-2041"
      );

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it("rejects contract ID with 57 characters", () => {
      const invalidId = "C" + "A".repeat(56);
      const result = validatePublicationRequest(
        "testnet",
        "testnet",
        invalidId,
        "report:REP-2041"
      );

      expect(result.valid).toBe(false);
      expect(result.errors).toContain("Contract identifier is invalid.");
    });

    it("accepts payload with leading and trailing whitespace", () => {
      const result = validatePublicationRequest(
        "testnet",
        "testnet",
        "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
        "  \nreport:REP-2041\t  "
      );

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it("accepts very long payload", () => {
      const longPayload = "report:REP-2041" + "x".repeat(1000);
      const result = validatePublicationRequest(
        "testnet",
        "testnet",
        "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
        longPayload
      );

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe("return value structure", () => {
    it("returns proper WalletValidation type with valid true", () => {
      const result = validatePublicationRequest(
        "testnet",
        "testnet",
        "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
        "report:REP-2041"
      );

      expect(result).toHaveProperty("valid");
      expect(result).toHaveProperty("errors");
      expect(result.valid).toBe(true);
      expect(Array.isArray(result.errors)).toBe(true);
    });

    it("returns proper WalletValidation type with valid false", () => {
      const result = validatePublicationRequest(
        "mainnet",
        "testnet",
        "INVALID",
        ""
      );

      expect(result).toHaveProperty("valid");
      expect(result).toHaveProperty("errors");
      expect(result.valid).toBe(false);
      expect(Array.isArray(result.errors)).toBe(true);
    });

    it("returns empty errors array for valid input", () => {
      const result = validatePublicationRequest(
        "testnet",
        "testnet",
        "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
        "report:REP-2041"
      );

      expect(result.errors).toEqual([]);
    });
  });
});
