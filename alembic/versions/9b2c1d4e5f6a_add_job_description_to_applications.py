"""add_job_description_to_applications

Revision ID: 9b2c1d4e5f6a
Revises: 4ca47247a732
Create Date: 2026-12-13 12:41:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '9b2c1d4e5f6a'
down_revision: Union[str, Sequence[str], None] = '4ca47247a732'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('applications', sa.Column('job_description', sa.Text(), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('applications', 'job_description')
