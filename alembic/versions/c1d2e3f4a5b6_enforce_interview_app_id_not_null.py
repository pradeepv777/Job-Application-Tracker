"""enforce_interview_application_id_not_null

Revision ID: c1d2e3f4a5b6
Revises: 9b2c1d4e5f6a
Create Date: 2026-12-26 19:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'c1d2e3f4a5b6'
down_revision: Union[str, Sequence[str], None] = '9b2c1d4e5f6a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("DELETE FROM interviews WHERE application_id IS NULL")
    op.alter_column('interviews', 'application_id', existing_type=sa.Integer(), nullable=False)


def downgrade() -> None:
    op.alter_column('interviews', 'application_id', existing_type=sa.Integer(), nullable=True)
