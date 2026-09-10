import {Component} from "@angular/core";
import { Header } from "../../../../layout/components/header/header";
import { TopNav } from "../../../../layout/components/top-nav/top-nav";
@Component(
  {imports: [Header, TopNav],
    standalone: true,
    selector: "app-panelCompra",
    styleUrl:"./panelCompra.css",
    templateUrl: "./panelCompra.html"
  }
)

export class PanelCompra{

}
