import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from '../../components/header/header';
import { TopNav } from '../../components/top-nav/top-nav';

@Component({
  selector: 'app-marco-app',
  imports: [RouterOutlet, Header, TopNav],
  templateUrl: './marco-app.html',
  styleUrl: './marco-app.css',
})
export class MarcoApp {}