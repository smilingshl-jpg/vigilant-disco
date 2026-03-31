# Database Design

## Entity Relationship

users → documents → concepts
users → attempts → questions ← documents
users → performance

## Tables

| Table | Purpose |
|---|---|
| users | Authenticated user accounts |
| documents | Uploaded study material files |
| concepts | AI-extracted concepts from documents |
| questions | Generated questions linked to concepts |
| attempts | Student answer submissions |
| performance | Aggregated scores per user/concept/TAC |
