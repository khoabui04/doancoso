# Pet Clinic Pro - DB Diagram

```mermaid
erDiagram
  USERS {
    varchar id PK
    text email
    text name
    enum role
    text password_hash
    text phone
    mediumtext avatar_url
    bool is_active
    timestamp created_at
  }

  DOCTORS {
    varchar id PK,FK
    text specialization
    varchar license_number
    int years_experience
    decimal consultation_fee
    text bio
    mediumtext avatar_url
    bool is_available
    timestamp created_at
    timestamp updated_at
  }

  CUSTOMERS {
    varchar id PK
    varchar user_id FK
    text name
    text email
    text phone
    text address
    bool is_active
    timestamp created_at
    timestamp updated_at
  }

  PETS {
    varchar id PK
    varchar customer_id FK
    text name
    text species
    text breed
    int age
    decimal weight
    text gender
    text microchip
    mediumtext image_url
    bool is_active
    timestamp created_at
    timestamp updated_at
  }

  APPOINTMENTS {
    varchar id PK
    varchar pet_id FK
    varchar customer_id FK
    varchar veterinarian_id FK
    timestamp appointment_date
    text appointment_type
    enum status
    text notes
    timestamp reminder_sent_at
    enum reminder_channel
    timestamp created_at
    timestamp updated_at
  }

  MEDICAL_RECORDS {
    varchar id PK
    varchar pet_id FK
    varchar appointment_id FK
    varchar veterinarian_id FK
    timestamp visit_date
    text symptoms
    text diagnosis
    text treatment
    text notes
    timestamp created_at
  }

  INVENTORY {
    varchar id PK
    text code
    text name
    text category
    text unit
    int stock
    int min_stock
    decimal price
    timestamp created_at
    timestamp updated_at
  }

  PRESCRIPTIONS {
    varchar id PK
    varchar medical_record_id FK
    varchar medicine_id FK
    int quantity
    text dosage
    text instructions
    timestamp created_at
  }

  STOCK_BATCHES {
    varchar id PK
    varchar inventory_id FK
    text batch_number
    int quantity
    timestamp expiry_date
    text supplier
    timestamp created_at
  }

  INVOICES {
    varchar id PK
    varchar customer_id FK
    varchar appointment_id FK
    text invoice_number
    decimal total_amount
    enum status
    timestamp issued_at
    timestamp due_date
    timestamp created_at
  }

  INVOICE_ITEMS {
    varchar id PK
    varchar invoice_id FK
    varchar inventory_id FK
    text description
    int quantity
    decimal unit_price
    decimal total_price
  }

  PAYMENTS {
    varchar id PK
    varchar invoice_id FK
    decimal amount
    enum payment_method
    timestamp payment_date
    text notes
    timestamp created_at
  }

  CAMERA_STREAMS {
    varchar id PK
    varchar pet_id FK
    text stream_url
    text room_number
    bool is_active
    timestamp created_at
    timestamp updated_at
  }

  DOCTOR_SHIFTS {
    varchar id PK
    varchar veterinarian_id FK
    timestamp shift_date
    text start_time
    text end_time
    enum status
    text notes
    timestamp created_at
    timestamp updated_at
  }

  APPOINTMENT_REMINDERS {
    varchar id PK
    varchar appointment_id FK
    enum channel
    text recipient
    text status
    text error
    timestamp sent_at
  }

  USERS ||--o| DOCTORS : "id"
  USERS ||--o{ CUSTOMERS : "user_id"
  USERS ||--o{ APPOINTMENTS : "veterinarian_id"
  USERS ||--o{ MEDICAL_RECORDS : "veterinarian_id"
  USERS ||--o{ DOCTOR_SHIFTS : "veterinarian_id"

  CUSTOMERS ||--o{ PETS : "customer_id"
  CUSTOMERS ||--o{ APPOINTMENTS : "customer_id"
  CUSTOMERS ||--o{ INVOICES : "customer_id"

  PETS ||--o{ APPOINTMENTS : "pet_id"
  PETS ||--o{ MEDICAL_RECORDS : "pet_id"
  PETS ||--o{ CAMERA_STREAMS : "pet_id"

  APPOINTMENTS ||--o{ MEDICAL_RECORDS : "appointment_id"
  APPOINTMENTS ||--o{ INVOICES : "appointment_id"
  APPOINTMENTS ||--o{ APPOINTMENT_REMINDERS : "appointment_id"

  MEDICAL_RECORDS ||--o{ PRESCRIPTIONS : "medical_record_id"

  INVENTORY ||--o{ PRESCRIPTIONS : "medicine_id"
  INVENTORY ||--o{ STOCK_BATCHES : "inventory_id"
  INVENTORY ||--o{ INVOICE_ITEMS : "inventory_id"

  INVOICES ||--o{ INVOICE_ITEMS : "invoice_id"
  INVOICES ||--o{ PAYMENTS : "invoice_id"
```

