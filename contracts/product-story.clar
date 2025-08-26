;; ProductStory.clar
;; Core contract for managing product stories in the Ethical Bite supply chain transparency system.
;; This contract handles creation, updates, and queries for product entries, including metadata,
;; media hashes, ethical scores, and basic journey milestones. It serves as the foundational
;; data layer for supply chain traceability, ensuring immutability and ownership control.

;; Constants
(define-constant ERR-UNAUTHORIZED u100)
(define-constant ERR-ALREADY-EXISTS u101)
(define-constant ERR-NOT-FOUND u102)
(define-constant ERR-INVALID-PARAM u103)
(define-constant ERR-PAUSED u104)
(define-constant ERR-MAX-METADATA-LEN u105)
(define-constant ERR-INVALID-ETHICAL-SCORE u106)
(define-constant ERR-NOT-OWNER u107)
(define-constant ERR-ALREADY-REGISTERED u108)
(define-constant MAX-METADATA-LEN u1024)
(define-constant MAX-MEDIA-HASH-LEN u32)
(define-constant MAX-JOURNEY-MILESTONES u50)
(define-constant MAX-TAGS u10)

;; Data Variables
(define-data-var contract-owner principal tx-sender)
(define-data-var product-counter uint u0)
(define-data-var paused bool false)

;; Data Maps
(define-map products
  { product-id: uint }
  {
    creator: principal,
    name: (string-ascii 100),
    origin: (string-ascii 100),
    metadata: (string-utf8 1024),
    media-hash: (buff 32), ;; SHA-256 or IPFS CID hash for photos/videos
    created-at: uint,
    ethical-score: uint, ;; 0-100 score based on verified practices
    status: (string-ascii 20), ;; e.g., "active", "archived"
    visibility: bool ;; Public or private
  }
)

(define-map product-journey-milestones
  { product-id: uint, milestone-id: uint }
  {
    description: (string-utf8 256),
    location: (string-ascii 100),
    timestamp: uint,
    verifier: principal
  }
)

(define-map product-tags
  { product-id: uint }
  { tags: (list 10 (string-ascii 50)) }
)

(define-map product-collaborators
  { product-id: uint, collaborator: principal }
  {
    role: (string-ascii 50),
    permissions: (list 5 (string-ascii 20)), ;; e.g., ["update", "verify"]
    added-at: uint
  }
)

(define-map product-ethical-claims
  { product-id: uint, claim-id: uint }
  {
    claim-type: (string-ascii 50), ;; e.g., "fair-trade", "organic"
    proof-hash: (buff 32),
    expiry: (optional uint),
    verified: bool
  }
)

(define-map product-revenue-shares
  { product-id: uint, participant: principal }
  {
    percentage: uint, ;; 0-100
    total-received: uint ;; In micro-STX or token units
  }
)

;; Read-Only Functions
(define-read-only (get-product-details (product-id uint))
  (map-get? products { product-id: product-id })
)

(define-read-only (get-product-journey-milestone (product-id uint) (milestone-id uint))
  (map-get? product-journey-milestones { product-id: product-id, milestone-id: milestone-id })
)

(define-read-only (get-product-tags (product-id uint))
  (map-get? product-tags { product-id: product-id })
)

(define-read-only (get-product-collaborator (product-id uint) (collaborator principal))
  (map-get? product-collaborators { product-id: product-id, collaborator: collaborator })
)

(define-read-only (get-product-ethical-claim (product-id uint) (claim-id uint))
  (map-get? product-ethical-claims { product-id: product-id, claim-id: claim-id })
)

(define-read-only (get-product-revenue-share (product-id uint) (participant principal))
  (map-get? product-revenue-shares { product-id: product-id, participant: participant })
)

(define-read-only (is-paused)
  (ok (var-get paused))
)

(define-read-only (get-contract-owner)
  (ok (var-get contract-owner))
)

(define-read-only (get-product-count)
  (ok (var-get product-counter))
)

(define-read-only (verify-ownership (product-id uint) (owner principal))
  (match (map-get? products { product-id: product-id })
    entry (ok (is-eq (get creator entry) owner))
    (err ERR-NOT-FOUND)
  )
)

;; Public Functions
(define-public (create-product 
  (name (string-ascii 100)) 
  (origin (string-ascii 100)) 
  (metadata (string-utf8 1024)) 
  (media-hash (buff 32))
  (ethical-score uint)
  (tags (list 10 (string-ascii 50))))
  (let
    (
      (product-id (+ (var-get product-counter) u1))
    )
    (if (var-get paused)
      (err ERR-PAUSED)
      (begin
        (asserts! (<= (len metadata) MAX-METADATA-LEN) (err ERR-MAX-METADATA-LEN))
        (asserts! (<= (len media-hash) MAX-MEDIA-HASH-LEN) (err ERR-INVALID-PARAM))
        (asserts! (<= ethical-score u100) (err ERR-INVALID-ETHICAL-SCORE))
        (asserts! (<= (len tags) MAX-TAGS) (err ERR-INVALID-PARAM))
        (map-set products
          { product-id: product-id }
          {
            creator: tx-sender,
            name: name,
            origin: origin,
            metadata: metadata,
            media-hash: media-hash,
            created-at: block-height,
            ethical-score: ethical-score,
            status: "active",
            visibility: true
          }
        )
        (map-set product-tags { product-id: product-id } { tags: tags })
        (var-set product-counter product-id)
        (ok product-id)
      )
    )
  )
)

(define-public (add-journey-milestone 
  (product-id uint)
  (milestone-id uint)
  (description (string-utf8 256))
  (location (string-ascii 100))
  (verifier principal))
  (match (map-get? products { product-id: product-id })
    entry
    (if (is-eq (get creator entry) tx-sender)
      (begin
        (asserts! (<= milestone-id MAX-JOURNEY-MILESTONES) (err ERR-INVALID-PARAM))
        (map-set product-journey-milestones
          { product-id: product-id, milestone-id: milestone-id }
          {
            description: description,
            location: location,
            timestamp: block-height,
            verifier: verifier
          }
        )
        (ok true)
      )
      (err ERR-NOT-OWNER)
    )
    (err ERR-NOT-FOUND)
  )
)

(define-public (update-ethical-score (product-id uint) (new-score uint))
  (match (map-get? products { product-id: product-id })
    entry
    (if (is-eq (get creator entry) tx-sender)
      (begin
        (asserts! (<= new-score u100) (err ERR-INVALID-ETHICAL-SCORE))
        (map-set products
          { product-id: product-id }
          (merge entry { ethical-score: new-score })
        )
        (ok true)
      )
      (err ERR-NOT-OWNER)
    )
    (err ERR-NOT-FOUND)
  )
)

(define-public (add-ethical-claim 
  (product-id uint)
  (claim-id uint)
  (claim-type (string-ascii 50))
  (proof-hash (buff 32))
  (expiry (optional uint)))
  (match (map-get? products { product-id: product-id })
    entry
    (if (is-eq (get creator entry) tx-sender)
      (begin
        (map-set product-ethical-claims
          { product-id: product-id, claim-id: claim-id }
          {
            claim-type: claim-type,
            proof-hash: proof-hash,
            expiry: expiry,
            verified: false
          }
        )
        (ok true)
      )
      (err ERR-NOT-OWNER)
    )
    (err ERR-NOT-FOUND)
  )
)

(define-public (verify-ethical-claim (product-id uint) (claim-id uint) (verifier principal))
  (match (map-get? product-ethical-claims { product-id: product-id, claim-id: claim-id })
    claim
    (match (map-get? products { product-id: product-id })
      entry
      (if (or (is-eq (get creator entry) tx-sender) (is-eq verifier tx-sender))
        (begin
          (map-set product-ethical-claims
            { product-id: product-id, claim-id: claim-id }
            (merge claim { verified: true })
          )
          (ok true)
        )
        (err ERR-UNAUTHORIZED)
      )
      (err ERR-NOT-FOUND)
    )
    (err ERR-NOT-FOUND)
  )
)

(define-public (add-collaborator
  (product-id uint)
  (collaborator principal)
  (role (string-ascii 50))
  (permissions (list 5 (string-ascii 20))))
  (match (map-get? products { product-id: product-id })
    entry
    (if (is-eq (get creator entry) tx-sender)
      (if (is-none (map-get? product-collaborators { product-id: product-id, collaborator: collaborator }))
        (begin
          (map-set product-collaborators
            { product-id: product-id, collaborator: collaborator }
            {
              role: role,
              permissions: permissions,
              added-at: block-height
            }
          )
          (ok true)
        )
        (err ERR-ALREADY-REGISTERED)
      )
      (err ERR-NOT-OWNER)
    )
    (err ERR-NOT-FOUND)
  )
)

(define-public (update-product-status (product-id uint) (new-status (string-ascii 20)) (new-visibility bool))
  (match (map-get? products { product-id: product-id })
    entry
    (if (is-eq (get creator entry) tx-sender)
      (begin
        (map-set products
          { product-id: product-id }
          (merge entry { status: new-status, visibility: new-visibility })
        )
        (ok true)
      )
      (err ERR-NOT-OWNER)
    )
    (err ERR-NOT-FOUND)
  )
)

(define-public (set-revenue-share
  (product-id uint)
  (participant principal)
  (percentage uint))
  (match (map-get? products { product-id: product-id })
    entry
    (if (is-eq (get creator entry) tx-sender)
      (begin
        (asserts! (<= percentage u100) (err ERR-INVALID-PARAM))
        (map-set product-revenue-shares
          { product-id: product-id, participant: participant }
          {
            percentage: percentage,
            total-received: u0
          }
        )
        (ok true)
      )
      (err ERR-NOT-OWNER)
    )
    (err ERR-NOT-FOUND)
  )
)

(define-public (update-revenue-received
  (product-id uint)
  (participant principal)
  (amount uint))
  (match (map-get? product-revenue-shares { product-id: product-id, participant: participant })
    share
    (match (map-get? products { product-id: product-id })
      entry
      (if (is-eq (get creator entry) tx-sender)
        (begin
          (map-set product-revenue-shares
            { product-id: product-id, participant: participant }
            (merge share { total-received: (+ (get total-received share) amount) })
          )
          (ok true)
        )
        (err ERR-NOT-OWNER)
      )
      (err ERR-NOT-FOUND)
    )
    (err ERR-NOT-FOUND)
  )
)

(define-public (transfer-ownership (product-id uint) (new-owner principal))
  (match (map-get? products { product-id: product-id })
    entry
    (if (is-eq (get creator entry) tx-sender)
      (begin
        (map-set products
          { product-id: product-id }
          (merge entry { creator: new-owner })
        )
        (ok true)
      )
      (err ERR-NOT-OWNER)
    )
    (err ERR-NOT-FOUND)
  )
)

;; Admin Functions
(define-public (pause-contract)
  (if (is-eq tx-sender (var-get contract-owner))
    (begin
      (var-set paused true)
      (ok true)
    )
    (err ERR-UNAUTHORIZED)
  )
)

(define-public (unpause-contract)
  (if (is-eq tx-sender (var-get contract-owner))
    (begin
      (var-set paused false)
      (ok true)
    )
    (err ERR-UNAUTHORIZED)
  )
)

(define-public (set-contract-owner (new-owner principal))
  (if (is-eq tx-sender (var-get contract-owner))
    (begin
      (var-set contract-owner new-owner)
      (ok true)
    )
    (err ERR-UNAUTHORIZED)
  )
)