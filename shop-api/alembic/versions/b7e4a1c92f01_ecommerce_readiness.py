"""Add categories, product stock, user_addresses, order shipping/invoice/stock_deducted

Revision ID: b7e4a1c92f01
Revises: a4f2c9d81b70
Create Date: 2026-12-25 00:52:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'b7e4a1c92f01'
down_revision: Union[str, Sequence[str], None] = 'a4f2c9d81b70'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


SEED_CATEGORIES = [
    ("Necklaces", "necklaces"),
    ("Jhumkas & Earrings", "jhumkas-earrings"),
    ("Bangles & Bracelets", "bangles-bracelets"),
    ("Bridal & Festive Sets", "bridal-festive-sets"),
    ("Rings", "rings"),
    ("Anklets", "anklets"),
    ("Chains & Pendants", "chains-pendants"),
]


def upgrade() -> None:
    categories_table = op.create_table(
        'categories',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=100), nullable=False),
        sa.Column('slug', sa.String(length=100), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('name'),
        sa.UniqueConstraint('slug'),
    )
    op.create_index(op.f('ix_categories_id'), 'categories', ['id'], unique=False)
    op.create_index(op.f('ix_categories_slug'), 'categories', ['slug'], unique=True)

    op.bulk_insert(
        categories_table,
        [{"name": name, "slug": slug} for name, slug in SEED_CATEGORIES],
    )

    op.add_column(
        'products',
        sa.Column('stock_quantity', sa.Integer(), server_default='0', nullable=False),
    )
    op.create_foreign_key(
        'fk_products_category_id',
        'products',
        'categories',
        ['category_id'],
        ['id'],
        ondelete='SET NULL',
    )

    op.create_table(
        'user_addresses',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.UUID(), nullable=False),
        sa.Column('label', sa.String(length=50), nullable=True),
        sa.Column('recipient_name', sa.String(length=255), nullable=False),
        sa.Column('phone', sa.String(length=30), nullable=False),
        sa.Column('address_line1', sa.String(length=255), nullable=False),
        sa.Column('address_line2', sa.String(length=255), nullable=True),
        sa.Column('city', sa.String(length=100), nullable=False),
        sa.Column('state', sa.String(length=100), nullable=False),
        sa.Column('pincode', sa.String(length=20), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_user_addresses_id'), 'user_addresses', ['id'], unique=False)
    op.create_index(op.f('ix_user_addresses_user_id'), 'user_addresses', ['user_id'], unique=False)

    op.add_column('orders', sa.Column('shipping_name', sa.String(length=255), nullable=True))
    op.add_column('orders', sa.Column('shipping_phone', sa.String(length=30), nullable=True))
    op.add_column('orders', sa.Column('shipping_address', sa.Text(), nullable=True))
    op.add_column('orders', sa.Column('invoice_number', sa.String(length=64), nullable=True))
    op.add_column(
        'orders',
        sa.Column('stock_deducted', sa.Boolean(), server_default='false', nullable=False),
    )
    op.create_index(op.f('ix_orders_invoice_number'), 'orders', ['invoice_number'], unique=True)


def downgrade() -> None:
    op.drop_index(op.f('ix_orders_invoice_number'), table_name='orders')
    op.drop_column('orders', 'stock_deducted')
    op.drop_column('orders', 'invoice_number')
    op.drop_column('orders', 'shipping_address')
    op.drop_column('orders', 'shipping_phone')
    op.drop_column('orders', 'shipping_name')

    op.drop_index(op.f('ix_user_addresses_user_id'), table_name='user_addresses')
    op.drop_index(op.f('ix_user_addresses_id'), table_name='user_addresses')
    op.drop_table('user_addresses')

    op.drop_constraint('fk_products_category_id', 'products', type_='foreignkey')
    op.drop_column('products', 'stock_quantity')

    op.drop_index(op.f('ix_categories_slug'), table_name='categories')
    op.drop_index(op.f('ix_categories_id'), table_name='categories')
    op.drop_table('categories')
