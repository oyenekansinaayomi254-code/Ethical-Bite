// ProductStory.test.ts
import { describe, expect, it, vi, beforeEach } from "vitest";

interface ClarityResponse<T> {
  ok: boolean;
  value: T | number;
}

interface ProductEntry {
  creator: string;
  name: string;
  origin: string;
  metadata: string;
  mediaHash: Buffer;
  createdAt: number;
  ethicalScore: number;
  status: string;
  visibility: boolean;
}

interface JourneyMilestone {
  description: string;
  location: string;
  timestamp: number;
  verifier: string;
}

interface EthicalClaim {
  claimType: string;
  proofHash: Buffer;
  expiry?: number;
  verified: boolean;
}

interface Collaborator {
  role: string;
  permissions: string[];
  addedAt: number;
}

interface RevenueShare {
  percentage: number;
  totalReceived: number;
}

interface ContractState {
  products: Map<number, ProductEntry>;
  productJourneyMilestones: Map<string, JourneyMilestone>;
  productTags: Map<number, { tags: string[] }>;
  productCollaborators: Map<string, Collaborator>;
  productEthicalClaims: Map<string, EthicalClaim>;
  productRevenueShares: Map<string, RevenueShare>;
  contractOwner: string;
  productCounter: number;
  paused: boolean;
  blockHeight: number;
}

class ProductStoryMock {
  private state: ContractState = {
    products: new Map(),
    productJourneyMilestones: new Map(),
    productTags: new Map(),
    productCollaborators: new Map(),
    productEthicalClaims: new Map(),
    productRevenueShares: new Map(),
    contractOwner: "deployer",
    productCounter: 0,
    paused: false,
    blockHeight: 1000,
  };

  private MAX_METADATA_LEN = 1024;
  private MAX_MEDIA_HASH_LEN = 32;
  private MAX_JOURNEY_MILESTONES = 50;
  private MAX_TAGS = 10;
  private MAX_NAME_LEN = 100;
  private MAX_ORIGIN_LEN = 100;
  private ERR_UNAUTHORIZED = 100;
  private ERR_ALREADY_EXISTS = 101;
  private ERR_NOT_FOUND = 102;
  private ERR_INVALID_PARAM = 103;
  private ERR_PAUSED = 104;
  private ERR_MAX_METADATA_LEN = 105;
  private ERR_INVALID_ETHICAL_SCORE = 106;
  private ERR_NOT_OWNER = 107;
  private ERR_ALREADY_REGISTERED = 108;

  private incrementBlockHeight() {
    this.state.blockHeight += 1;
  }

  getProductDetails(productId: number): ClarityResponse<ProductEntry | null> {
    return { ok: true, value: this.state.products.get(productId) ?? null };
  }

  getProductJourneyMilestone(productId: number, milestoneId: number): ClarityResponse<JourneyMilestone | null> {
    const key = `${productId}-${milestoneId}`;
    return { ok: true, value: this.state.productJourneyMilestones.get(key) ?? null };
  }

  getProductTags(productId: number): ClarityResponse<{ tags: string[] } | null> {
    return { ok: true, value: this.state.productTags.get(productId) ?? null };
  }

  getProductCollaborator(productId: number, collaborator: string): ClarityResponse<Collaborator | null> {
    const key = `${productId}-${collaborator}`;
    return { ok: true, value: this.state.productCollaborators.get(key) ?? null };
  }

  getProductEthicalClaim(productId: number, claimId: number): ClarityResponse<EthicalClaim | null> {
    const key = `${productId}-${claimId}`;
    return { ok: true, value: this.state.productEthicalClaims.get(key) ?? null };
  }

  getProductRevenueShare(productId: number, participant: string): ClarityResponse<RevenueShare | null> {
    const key = `${productId}-${participant}`;
    return { ok: true, value: this.state.productRevenueShares.get(key) ?? null };
  }

  isPaused(): ClarityResponse<boolean> {
    return { ok: true, value: this.state.paused };
  }

  getContractOwner(): ClarityResponse<string> {
    return { ok: true, value: this.state.contractOwner };
  }

  getProductCount(): ClarityResponse<number> {
    return { ok: true, value: this.state.productCounter };
  }

  verifyOwnership(productId: number, owner: string): ClarityResponse<boolean> {
    const entry = this.state.products.get(productId);
    if (!entry) {
      return { ok: false, value: this.ERR_NOT_FOUND };
    }
    return { ok: true, value: entry.creator === owner };
  }

  createProduct(
    caller: string,
    name: string,
    origin: string,
    metadata: string,
    mediaHash: Buffer,
    ethicalScore: number,
    tags: string[]
  ): ClarityResponse<number> {
    this.incrementBlockHeight();
    if (this.state.paused) {
      return { ok: false, value: this.ERR_PAUSED };
    }
    if (name.length > this.MAX_NAME_LEN || origin.length > this.MAX_ORIGIN_LEN) {
      return { ok: false, value: this.ERR_INVALID_PARAM };
    }
    if (metadata.length > this.MAX_METADATA_LEN) {
      return { ok: false, value: this.ERR_MAX_METADATA_LEN };
    }
    if (mediaHash.length !== this.MAX_MEDIA_HASH_LEN) {
      return { ok: false, value: this.ERR_INVALID_PARAM };
    }
    if (ethicalScore > 100) {
      return { ok: false, value: this.ERR_INVALID_ETHICAL_SCORE };
    }
    if (tags.length > this.MAX_TAGS) {
      return { ok: false, value: this.ERR_INVALID_PARAM };
    }
    const productId = this.state.productCounter + 1;
    this.state.products.set(productId, {
      creator: caller,
      name,
      origin,
      metadata,
      mediaHash,
      createdAt: this.state.blockHeight,
      ethicalScore,
      status: "active",
      visibility: true,
    });
    this.state.productTags.set(productId, { tags });
    this.state.productCounter = productId;
    return { ok: true, value: productId };
  }

  addJourneyMilestone(
    caller: string,
    productId: number,
    milestoneId: number,
    description: string,
    location: string,
    verifier: string
  ): ClarityResponse<boolean> {
    this.incrementBlockHeight();
    const entry = this.state.products.get(productId);
    if (!entry) {
      return { ok: false, value: this.ERR_NOT_FOUND };
    }
    if (entry.creator !== caller) {
      return { ok: false, value: this.ERR_NOT_OWNER };
    }
    if (milestoneId > this.MAX_JOURNEY_MILESTONES) {
      return { ok: false, value: this.ERR_INVALID_PARAM };
    }
    const key = `${productId}-${milestoneId}`;
    this.state.productJourneyMilestones.set(key, {
      description,
      location,
      timestamp: this.state.blockHeight,
      verifier,
    });
    return { ok: true, value: true };
  }

  updateEthicalScore(caller: string, productId: number, newScore: number): ClarityResponse<boolean> {
    const entry = this.state.products.get(productId);
    if (!entry) {
      return { ok: false, value: this.ERR_NOT_FOUND };
    }
    if (entry.creator !== caller) {
      return { ok: false, value: this.ERR_NOT_OWNER };
    }
    if (newScore > 100) {
      return { ok: false, value: this.ERR_INVALID_ETHICAL_SCORE };
    }
    entry.ethicalScore = newScore;
    this.state.products.set(productId, entry);
    return { ok: true, value: true };
  }

  addEthicalClaim(
    caller: string,
    productId: number,
    claimId: number,
    claimType: string,
    proofHash: Buffer,
    expiry?: number
  ): ClarityResponse<boolean> {
    const entry = this.state.products.get(productId);
    if (!entry) {
      return { ok: false, value: this.ERR_NOT_FOUND };
    }
    if (entry.creator !== caller) {
      return { ok: false, value: this.ERR_NOT_OWNER };
    }
    const key = `${productId}-${claimId}`;
    this.state.productEthicalClaims.set(key, {
      claimType,
      proofHash,
      expiry,
      verified: false,
    });
    return { ok: true, value: true };
  }

  verifyEthicalClaim(caller: string, productId: number, claimId: number, verifier: string): ClarityResponse<boolean> {
    const key = `${productId}-${claimId}`;
    const claim = this.state.productEthicalClaims.get(key);
    if (!claim) {
      return { ok: false, value: this.ERR_NOT_FOUND };
    }
    const entry = this.state.products.get(productId);
    if (!entry) {
      return { ok: false, value: this.ERR_NOT_FOUND };
    }
    if (entry.creator !== caller && verifier !== caller) {
      return { ok: false, value: this.ERR_UNAUTHORIZED };
    }
    claim.verified = true;
    this.state.productEthicalClaims.set(key, claim);
    return { ok: true, value: true };
  }

  addCollaborator(
    caller: string,
    productId: number,
    collaborator: string,
    role: string,
    permissions: string[]
  ): ClarityResponse<boolean> {
    this.incrementBlockHeight();
    const entry = this.state.products.get(productId);
    if (!entry) {
      return { ok: false, value: this.ERR_NOT_FOUND };
    }
    if (entry.creator !== caller) {
      return { ok: false, value: this.ERR_NOT_OWNER };
    }
    const key = `${productId}-${collaborator}`;
    if (this.state.productCollaborators.has(key)) {
      return { ok: false, value: this.ERR_ALREADY_REGISTERED };
    }
    this.state.productCollaborators.set(key, {
      role,
      permissions,
      addedAt: this.state.blockHeight,
    });
    return { ok: true, value: true };
  }

  updateProductStatus(caller: string, productId: number, newStatus: string, newVisibility: boolean): ClarityResponse<boolean> {
    const entry = this.state.products.get(productId);
    if (!entry) {
      return { ok: false, value: this.ERR_NOT_FOUND };
    }
    if (entry.creator !== caller) {
      return { ok: false, value: this.ERR_NOT_OWNER };
    }
    entry.status = newStatus;
    entry.visibility = newVisibility;
    this.state.products.set(productId, entry);
    return { ok: true, value: true };
  }

  setRevenueShare(caller: string, productId: number, participant: string, percentage: number): ClarityResponse<boolean> {
    const entry = this.state.products.get(productId);
    if (!entry) {
      return { ok: false, value: this.ERR_NOT_FOUND };
    }
    if (entry.creator !== caller) {
      return { ok: false, value: this.ERR_NOT_OWNER };
    }
    if (percentage > 100) {
      return { ok: false, value: this.ERR_INVALID_PARAM };
    }
    const key = `${productId}-${participant}`;
    this.state.productRevenueShares.set(key, {
      percentage,
      totalReceived: 0,
    });
    return { ok: true, value: true };
  }

  updateRevenueReceived(caller: string, productId: number, participant: string, amount: number): ClarityResponse<boolean> {
    const key = `${productId}-${participant}`;
    const share = this.state.productRevenueShares.get(key);
    if (!share) {
      return { ok: false, value: this.ERR_NOT_FOUND };
    }
    const entry = this.state.products.get(productId);
    if (!entry) {
      return { ok: false, value: this.ERR_NOT_FOUND };
    }
    if (entry.creator !== caller) {
      return { ok: false, value: this.ERR_NOT_OWNER };
    }
    share.totalReceived += amount;
    this.state.productRevenueShares.set(key, share);
    return { ok: true, value: true };
  }

  transferOwnership(caller: string, productId: number, newOwner: string): ClarityResponse<boolean> {
    const entry = this.state.products.get(productId);
    if (!entry) {
      return { ok: false, value: this.ERR_NOT_FOUND };
    }
    if (entry.creator !== caller) {
      return { ok: false, value: this.ERR_NOT_OWNER };
    }
    entry.creator = newOwner;
    this.state.products.set(productId, entry);
    return { ok: true, value: true };
  }

  pauseContract(caller: string): ClarityResponse<boolean> {
    if (caller !== this.state.contractOwner) {
      return { ok: false, value: this.ERR_UNAUTHORIZED };
    }
    this.state.paused = true;
    return { ok: true, value: true };
  }

  unpauseContract(caller: string): ClarityResponse<boolean> {
    if (caller !== this.state.contractOwner) {
      return { ok: false, value: this.ERR_UNAUTHORIZED };
    }
    this.state.paused = false;
    return { ok: true, value: true };
  }

  setContractOwner(caller: string, newOwner: string): ClarityResponse<boolean> {
    if (caller !== this.state.contractOwner) {
      return { ok: false, value: this.ERR_UNAUTHORIZED };
    }
    this.state.contractOwner = newOwner;
    return { ok: true, value: true };
  }
}

const accounts = {
  deployer: "deployer",
  producer: "wallet_1",
  verifier: "wallet_2",
  collaborator: "wallet_3",
  participant: "wallet_4",
};

const mockMediaHash = Buffer.alloc(32, "mockhash12345678901234567890123456");

describe("ProductStory Contract", () => {
  let contract: ProductStoryMock;

  beforeEach(() => {
    contract = new ProductStoryMock();
    vi.resetAllMocks();
  });

  it("should initialize with correct defaults", () => {
    expect(contract.getContractOwner()).toEqual({ ok: true, value: "deployer" });
    expect(contract.getProductCount()).toEqual({ ok: true, value: 0 });
    expect(contract.isPaused()).toEqual({ ok: true, value: false });
  });

  it("should allow creator to create a product", () => {
    const createResult = contract.createProduct(
      accounts.producer,
      "Organic Coffee",
      "Ethiopia",
      "Fair trade certified beans",
      mockMediaHash,
      85,
      ["organic", "fair-trade"]
    );
    expect(createResult).toEqual({ ok: true, value: 1 });

    const details = contract.getProductDetails(1);
    expect(details).toEqual({
      ok: true,
      value: expect.objectContaining({
        creator: accounts.producer,
        name: "Organic Coffee",
        origin: "Ethiopia",
        ethicalScore: 85,
        status: "active",
        visibility: true,
      }),
    });

    const tags = contract.getProductTags(1);
    expect(tags).toEqual({
      ok: true,
      value: { tags: ["organic", "fair-trade"] },
    });
  });

  it("should prevent creation when paused", () => {
    contract.pauseContract(accounts.deployer);

    const createResult = contract.createProduct(
      accounts.producer,
      "Test Product",
      "Origin",
      "Metadata",
      mockMediaHash,
      50,
      []
    );
    expect(createResult).toEqual({ ok: false, value: 104 });
  });

  it("should validate parameters during creation", () => {
    const longMetadata = "a".repeat(1025);
    const invalidCreate = contract.createProduct(
      accounts.producer,
      "Test",
      "Origin",
      longMetadata,
      mockMediaHash,
      50,
      []
    );
    expect(invalidCreate).toEqual({ ok: false, value: 105 });

    const invalidScore = contract.createProduct(
      accounts.producer,
      "Test",
      "Origin",
      "Metadata",
      mockMediaHash,
      101,
      []
    );
    expect(invalidScore).toEqual({ ok: false, value: 106 });

    const invalidMediaHash = Buffer.alloc(33);
    const invalidHash = contract.createProduct(
      accounts.producer,
      "Test",
      "Origin",
      "Metadata",
      invalidMediaHash,
      50,
      []
    );
    expect(invalidHash).toEqual({ ok: false, value: 103 });
  });

  it("should allow owner to add journey milestone", () => {
    contract.createProduct(
      accounts.producer,
      "Test Product",
      "Origin",
      "Metadata",
      mockMediaHash,
      50,
      []
    );

    const addMilestone = contract.addJourneyMilestone(
      accounts.producer,
      1,
      1,
      "Harvested",
      "Farm Location",
      accounts.verifier
    );
    expect(addMilestone).toEqual({ ok: true, value: true });

    const milestone = contract.getProductJourneyMilestone(1, 1);
    expect(milestone).toEqual({
      ok: true,
      value: expect.objectContaining({
        description: "Harvested",
        location: "Farm Location",
        verifier: accounts.verifier,
      }),
    });
  });

  it("should prevent non-owner from adding milestone", () => {
    contract.createProduct(
      accounts.producer,
      "Test Product",
      "Origin",
      "Metadata",
      mockMediaHash,
      50,
      []
    );

    const addMilestone = contract.addJourneyMilestone(
      accounts.verifier,
      1,
      1,
      "Harvested",
      "Farm Location",
      accounts.verifier
    );
    expect(addMilestone).toEqual({ ok: false, value: 107 });
  });

  it("should allow owner to update ethical score", () => {
    contract.createProduct(
      accounts.producer,
      "Test Product",
      "Origin",
      "Metadata",
      mockMediaHash,
      50,
      []
    );

    const updateScore = contract.updateEthicalScore(accounts.producer, 1, 75);
    expect(updateScore).toEqual({ ok: true, value: true });

    const details = contract.getProductDetails(1);
    expect(details.value?.ethicalScore).toBe(75);
  });

  it("should allow owner to add and verify ethical claim", () => {
    contract.createProduct(
      accounts.producer,
      "Test Product",
      "Origin",
      "Metadata",
      mockMediaHash,
      50,
      []
    );

    const addClaim = contract.addEthicalClaim(
      accounts.producer,
      1,
      1,
      "organic",
      mockMediaHash,
      10000
    );
    expect(addClaim).toEqual({ ok: true, value: true });

    let claim = contract.getProductEthicalClaim(1, 1);
    expect(claim).toEqual({
      ok: true,
      value: expect.objectContaining({ verified: false }),
    });

    const verifyClaim = contract.verifyEthicalClaim(accounts.producer, 1, 1, accounts.verifier);
    expect(verifyClaim).toEqual({ ok: true, value: true });

    claim = contract.getProductEthicalClaim(1, 1);
    expect(claim.value?.verified).toBe(true);
  });

  it("should allow verifier to verify ethical claim", () => {
    contract.createProduct(
      accounts.producer,
      "Test Product",
      "Origin",
      "Metadata",
      mockMediaHash,
      50,
      []
    );

    contract.addEthicalClaim(
      accounts.producer,
      1,
      1,
      "organic",
      mockMediaHash
    );

    const verifyClaim = contract.verifyEthicalClaim(accounts.verifier, 1, 1, accounts.verifier);
    expect(verifyClaim).toEqual({ ok: true, value: true });
  });

  it("should prevent unauthorized verification", () => {
    contract.createProduct(
      accounts.producer,
      "Test Product",
      "Origin",
      "Metadata",
      mockMediaHash,
      50,
      []
    );

    contract.addEthicalClaim(
      accounts.producer,
      1,
      1,
      "organic",
      mockMediaHash
    );

    const verifyClaim = contract.verifyEthicalClaim(accounts.collaborator, 1, 1, accounts.verifier);
    expect(verifyClaim).toEqual({ ok: false, value: 100 });
  });

  it("should allow owner to add collaborator", () => {
    contract.createProduct(
      accounts.producer,
      "Test Product",
      "Origin",
      "Metadata",
      mockMediaHash,
      50,
      []
    );

    const addCollab = contract.addCollaborator(
      accounts.producer,
      1,
      accounts.collaborator,
      "editor",
      ["update", "verify"]
    );
    expect(addCollab).toEqual({ ok: true, value: true });

    const collab = contract.getProductCollaborator(1, accounts.collaborator);
    expect(collab).toEqual({
      ok: true,
      value: expect.objectContaining({ role: "editor" }),
    });
  });

  it("should prevent duplicate collaborator addition", () => {
    contract.createProduct(
      accounts.producer,
      "Test Product",
      "Origin",
      "Metadata",
      mockMediaHash,
      50,
      []
    );

    contract.addCollaborator(
      accounts.producer,
      1,
      accounts.collaborator,
      "editor",
      ["update"]
    );

    const duplicate = contract.addCollaborator(
      accounts.producer,
      1,
      accounts.collaborator,
      "editor",
      ["update"]
    );
    expect(duplicate).toEqual({ ok: false, value: 108 });
  });

  it("should allow owner to update product status", () => {
    contract.createProduct(
      accounts.producer,
      "Test Product",
      "Origin",
      "Metadata",
      mockMediaHash,
      50,
      []
    );

    const updateStatus = contract.updateProductStatus(accounts.producer, 1, "archived", false);
    expect(updateStatus).toEqual({ ok: true, value: true });

    const details = contract.getProductDetails(1);
    expect(details.value?.status).toBe("archived");
    expect(details.value?.visibility).toBe(false);
  });

  it("should allow owner to set and update revenue share", () => {
    contract.createProduct(
      accounts.producer,
      "Test Product",
      "Origin",
      "Metadata",
      mockMediaHash,
      50,
      []
    );

    const setShare = contract.setRevenueShare(accounts.producer, 1, accounts.participant, 20);
    expect(setShare).toEqual({ ok: true, value: true });

    let share = contract.getProductRevenueShare(1, accounts.participant);
    expect(share.value?.percentage).toBe(20);
    expect(share.value?.totalReceived).toBe(0);

    const updateReceived = contract.updateRevenueReceived(accounts.producer, 1, accounts.participant, 500);
    expect(updateReceived).toEqual({ ok: true, value: true });

    share = contract.getProductRevenueShare(1, accounts.participant);
    expect(share.value?.totalReceived).toBe(500);
  });

  it("should allow owner to transfer ownership", () => {
    contract.createProduct(
      accounts.producer,
      "Test Product",
      "Origin",
      "Metadata",
      mockMediaHash,
      50,
      []
    );

    const transfer = contract.transferOwnership(accounts.producer, 1, accounts.verifier);
    expect(transfer).toEqual({ ok: true, value: true });

    const details = contract.getProductDetails(1);
    expect(details.value?.creator).toBe(accounts.verifier);
  });

  it("should prevent non-owner from transferring ownership", () => {
    contract.createProduct(
      accounts.producer,
      "Test Product",
      "Origin",
      "Metadata",
      mockMediaHash,
      50,
      []
    );

    const transfer = contract.transferOwnership(accounts.verifier, 1, accounts.verifier);
    expect(transfer).toEqual({ ok: false, value: 107 });
  });

  it("should prevent non-admin from pausing", () => {
    const pause = contract.pauseContract(accounts.producer);
    expect(pause).toEqual({ ok: false, value: 100 });
  });

  it("should allow admin to set new contract owner", () => {
    const setOwner = contract.setContractOwner(accounts.deployer, accounts.producer);
    expect(setOwner).toEqual({ ok: true, value: true });
    expect(contract.getContractOwner()).toEqual({ ok: true, value: accounts.producer });
  });
});