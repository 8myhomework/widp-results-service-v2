import { NgModule } from "@angular/core";
import { RouterModule, Routes } from "@angular/router";
import { HomePageComponent } from "./home-page/home-page/home-page.component";
import { QuestionairePageComponent } from "./pages/questionaire-page/questionaire-page.component";

const routes: Routes = [
  { path: "questions", component: QuestionairePageComponent },
  { path: "", component: HomePageComponent },
  { path: "**", redirectTo: "questions", pathMatch: "full" },
];

@NgModule({
  imports: [
    RouterModule.forRoot(routes, {
      initialNavigation: "enabledBlocking",
    }),
  ],
  exports: [RouterModule],
})
export class AppRoutingModule {}
