"""Initial platform baseline.

This intentionally creates no business tables. Domain-owned tables will be
introduced by the first domain migrations in their implementation phases.
"""

revision = "0001_platform_baseline"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
