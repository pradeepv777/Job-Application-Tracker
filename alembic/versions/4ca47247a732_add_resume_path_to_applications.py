"""add_resume_path_to_applications

Revision ID: 4ca47247a732
Revises: 8c8ac3a29774
Create Date: 2026-12-13 12:21:57.177298

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '4ca47247a732'
down_revision: Union[str, Sequence[str], None] = '8c8ac3a29774'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('applications', sa.Column('resume_path', sa.String(), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('applications', 'resume_path')
