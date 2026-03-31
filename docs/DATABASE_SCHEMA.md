# Database Schema

## Tables

### users
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | auto-generated |
| email | VARCHAR UNIQUE | login identifier |
| password_hash | TEXT | bcrypt hashed |
| name | VARCHAR | display name |
| created_at | TIMESTAMP | default NOW() |

---

### documents
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| user_id | UUID FK → users | |
| file_name | VARCHAR | original filename |
| file_type | VARCHAR | pdf / png / jpg / txt |
| file_path | TEXT | storage path |
| text_content | TEXT | extracted raw text |
| status | VARCHAR | pending / processing / done / error |
| created_at | TIMESTAMP | |

---

### concepts
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| document_id | UUID FK → documents | |
| name | VARCHAR | concept label |
| difficulty | SMALLINT | 1–5 |
| created_at | TIMESTAMP | |

---

### questions
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| concept_id | UUID FK → concepts | |
| question_text | TEXT | |
| answer | TEXT | correct answer |
| explanation | TEXT | step-by-step solution |
| difficulty | SMALLINT | 1–5 |
| tac_type | CHAR(1) | K / T / A / C |
| created_at | TIMESTAMP | |

---

### attempts
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| user_id | UUID FK → users | |
| question_id | UUID FK → questions | |
| answer | TEXT | student's answer |
| correct | BOOLEAN | |
| score | SMALLINT | 0–100 |
| time_taken | INTEGER | seconds |
| feedback | TEXT | AI feedback |
| created_at | TIMESTAMP | |

---

### skill_profile
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| user_id | UUID FK → users | |
| concept | VARCHAR | concept name |
| accuracy | NUMERIC(5,2) | 0–100 avg |
| difficulty_level | SMALLINT | current difficulty 1–5 |
| attempt_count | INTEGER | total attempts |
| tac_type | CHAR(1) | K / T / A / C |
| last_updated | TIMESTAMP | |
| UNIQUE | (user_id, concept, tac_type) | |

---

## Entity Relationships

```
users
  └─► documents
        └─► concepts
              └─► questions
                    └─► attempts ◄─── users
users
  └─► skill_profile
```
