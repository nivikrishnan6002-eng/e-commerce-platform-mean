import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

interface Product {
  _id: string; name: string; description: string; category: string;
  price: number; stock: number; imageUrl?: string;
}
interface CartItem { product: Product; quantity: number; }

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <header class="topbar">
    <a class="brand" href="#" (click)="view='shop'">ShopEase<span>.</span></a>
    <nav>
      <button [class.active]="view==='shop'" (click)="view='shop'">Shop</button>
      <button [class.active]="view==='cart'" (click)="view='cart'">Cart ({{cartCount}})</button>
      <button [class.active]="view==='orders'" (click)="view='orders'; loadOrders()">Orders</button>
      <button [class.active]="view==='admin'" (click)="view='admin'">Manage Products</button>
    </nav>
  </header>

  <main>
    <section class="hero" *ngIf="view==='shop'">
      <div><p class="eyebrow">EVERYDAY FINDS, BETTER PRICES</p>
        <h1>Find what you<br><span>love to shop.</span></h1>
        <p class="hero-copy">Discover useful products for your everyday life.</p>
        <button class="primary" (click)="scrollToProducts()">Explore products</button>
      </div>
      <div class="hero-art"><div class="art-circle">SHOP<br>SMART</div><div class="floating-card">✦ New arrivals</div></div>
    </section>

    <section *ngIf="view==='shop'" id="products" class="section">
      <div class="section-heading"><div><p class="eyebrow">OUR COLLECTION</p><h2>Featured products</h2></div>
        <span class="muted">{{products.length}} products</span></div>
      <div class="toolbar">
        <input [(ngModel)]="search" (input)="loadProducts()" placeholder="Search products...">
        <select [(ngModel)]="category" (change)="loadProducts()">
          <option>All</option><option>Electronics</option><option>Fashion</option><option>Home</option><option>Books</option><option>Accessories</option>
        </select>
      </div>
      <p class="notice" *ngIf="message">{{message}}</p>
      <div class="products" *ngIf="products.length; else emptyProducts">
        <article class="product-card" *ngFor="let p of products">
          <div class="product-image"><img *ngIf="p.imageUrl; else placeholder" [src]="p.imageUrl" [alt]="p.name"><ng-template #placeholder><span>✦</span></ng-template></div>
          <div class="product-info"><small>{{p.category}}</small><h3>{{p.name}}</h3><p>{{p.description}}</p>
            <div class="product-bottom"><strong>{{p.price | currency:'INR':'symbol':'1.0-2'}}</strong>
              <button class="small-primary" [disabled]="p.stock<1" (click)="addToCart(p)">{{p.stock<1?'Out of stock':'Add to cart'}}</button></div>
            <small class="stock">{{p.stock}} in stock</small>
          </div>
        </article>
      </div>
      <ng-template #emptyProducts><div class="empty">No products found. Add products in Manage Products.</div></ng-template>
    </section>

    <section class="section narrow" *ngIf="view==='cart'">
      <p class="eyebrow">YOUR SELECTION</p><h2>Shopping cart</h2>
      <div *ngIf="cart.length; else emptyCart">
        <div class="cart-row" *ngFor="let item of cart"><div><b>{{item.product.name}}</b><small>{{item.product.price | currency:'INR'}} each</small></div>
          <div class="quantity"><button (click)="changeQty(item,-1)">−</button><span>{{item.quantity}}</span><button (click)="changeQty(item,1)">+</button></div>
          <b>{{item.product.price*item.quantity | currency:'INR'}}</b><button class="remove" (click)="remove(item)">Remove</button></div>
        <div class="total">Total <strong>{{cartTotal | currency:'INR'}}</strong></div>
        <h3>Delivery details</h3>
        <div class="form-grid"><input [(ngModel)]="customerName" placeholder="Full name"><input [(ngModel)]="email" type="email" placeholder="Email address"><textarea [(ngModel)]="address" placeholder="Delivery address"></textarea></div>
        <button class="primary" (click)="placeOrder()" [disabled]="busy">Place order</button>
      </div>
      <ng-template #emptyCart><div class="empty">Your cart is empty. <button class="text-button" (click)="view='shop'">Continue shopping</button></div></ng-template>
    </section>

    <section class="section narrow" *ngIf="view==='orders'">
      <p class="eyebrow">ORDER HISTORY</p><h2>Customer orders</h2>
      <p class="notice" *ngIf="message">{{message}}</p>
      <div class="order-card" *ngFor="let order of orders"><div class="order-top"><b>{{order.customerName}}</b><span class="status">{{order.status}}</span></div>
        <small>{{order.email}} · {{order.createdAt | date:'medium'}}</small>
        <p>{{order.items.length}} item(s) · {{order.total | currency:'INR'}}</p></div>
      <div class="empty" *ngIf="!orders.length">No orders found.</div>
    </section>

    <section class="section narrow" *ngIf="view==='admin'">
      <p class="eyebrow">STORE ADMINISTRATION</p><h2>Manage products</h2>
      <form class="admin-form" (ngSubmit)="saveProduct()">
        <input [(ngModel)]="form.name" name="name" placeholder="Product name" required maxlength="120">
        <textarea [(ngModel)]="form.description" name="description" placeholder="Description" required></textarea>
        <div class="form-grid"><select [(ngModel)]="form.category" name="category"><option>Electronics</option><option>Fashion</option><option>Home</option><option>Books</option><option>Accessories</option></select>
          <input [(ngModel)]="form.price" name="price" type="number" min="0" placeholder="Price" required>
          <input [(ngModel)]="form.stock" name="stock" type="number" min="0" placeholder="Stock" required>
          <input [(ngModel)]="form.imageUrl" name="imageUrl" placeholder="Image URL (optional)"></div>
        <div class="actions"><button class="primary" type="submit" [disabled]="busy">{{editingId?'Update product':'Add product'}}</button><button type="button" class="secondary" (click)="resetForm()">Clear</button></div>
      </form>
      <p class="notice" *ngIf="message">{{message}}</p>
      <div class="admin-row" *ngFor="let p of products"><div><b>{{p.name}}</b><small>{{p.category}} · {{p.price | currency:'INR'}} · Stock: {{p.stock}}</small></div>
        <div class="actions"><button class="secondary" (click)="editProduct(p)">Edit</button><button class="danger" (click)="deleteProduct(p)">Delete</button></div></div>
    </section>
  </main>
  <footer>© {{year}} ShopEase. Built with Angular, Node.js, Express & MongoDB.</footer>
  `,
  styles: []
})
export class AppComponent implements OnInit {
  private http = inject(HttpClient);
  products: Product[] = [];
  orders: any[] = [];
  cart: CartItem[] = [];
  view = 'shop'; search = ''; category = 'All'; message = '';
  customerName = ''; email = ''; address = ''; busy = false;
  editingId = '';
  form: any = { name: '', description: '', category: 'Electronics', price: 0, stock: 0, imageUrl: '' };
  year = new Date().getFullYear();

  ngOnInit() {
    try { this.cart = JSON.parse(localStorage.getItem('shopease-cart') || '[]'); } catch { this.cart = []; }
    this.loadProducts();
  }
  get cartCount() { return this.cart.reduce((n, i) => n + i.quantity, 0); }
  get cartTotal() { return this.cart.reduce((n, i) => n + i.product.price * i.quantity, 0); }
  loadProducts() {
    this.http.get<Product[]>('/api/products', { params: { q: this.search, category: this.category } })
      .subscribe({ next: data => this.products = data, error: () => this.message = 'Could not load products. Check the API and database connection.' });
  }
  scrollToProducts() { document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' }); }
  persistCart() { localStorage.setItem('shopease-cart', JSON.stringify(this.cart)); }
  addToCart(product: Product) {
    const found = this.cart.find(i => i.product._id === product._id);
    if (found) found.quantity++; else this.cart.push({ product, quantity: 1 });
    this.persistCart(); this.message = `${product.name} added to cart.`;
  }
  changeQty(item: CartItem, delta: number) {
    item.quantity += delta;
    if (item.quantity < 1) this.remove(item);
    this.persistCart();
  }
  remove(item: CartItem) { this.cart = this.cart.filter(i => i !== item); this.persistCart(); }
  placeOrder() {
    if (!this.customerName.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email) || !this.address.trim()) {
      this.message = 'Enter your name, a valid email, and delivery address.'; return;
    }
    this.busy = true;
    const body = { customerName: this.customerName, email: this.email, address: this.address,
      items: this.cart.map(i => ({ productId: i.product._id, quantity: i.quantity })) };
    this.http.post('/api/orders', body).subscribe({
      next: () => { this.cart = []; this.persistCart(); this.customerName=''; this.email=''; this.address=''; this.message='Order placed successfully!'; this.busy=false; this.view='orders'; this.loadOrders(); this.loadProducts(); },
      error: (e) => { this.message = e.error?.message || 'Could not place order.'; this.busy=false; }
    });
  }
  loadOrders() { this.http.get<any[]>('/api/orders').subscribe({ next: d => this.orders=d, error: () => this.message='Could not load orders.' }); }
  saveProduct() {
    if (!this.form.name.trim() || !this.form.description.trim() || Number(this.form.price)<0 || Number(this.form.stock)<0) { this.message='Enter valid product details.'; return; }
    this.busy=true;
    const request = this.editingId ? this.http.put(`/api/products/${this.editingId}`, this.form) : this.http.post('/api/products', this.form);
    request.subscribe({ next: () => { this.message=this.editingId?'Product updated.':'Product added.'; this.busy=false; this.resetForm(); this.loadProducts(); },
      error: e => { this.message=e.error?.message || 'Could not save product.'; this.busy=false; } });
  }
  editProduct(p: Product) { this.editingId=p._id; this.form={...p}; window.scrollTo({top:0,behavior:'smooth'}); }
  deleteProduct(p: Product) {
    if (!confirm(`Delete ${p.name}?`)) return;
    this.http.delete(`/api/products/${p._id}`).subscribe({ next: () => { this.message='Product deleted.'; this.loadProducts(); },
      error: e => this.message=e.error?.message || 'Could not delete product.' });
  }
  resetForm() { this.editingId=''; this.form={name:'',description:'',category:'Electronics',price:0,stock:0,imageUrl:''}; }
}
