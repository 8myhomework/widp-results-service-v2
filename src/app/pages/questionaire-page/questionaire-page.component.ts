import { Component } from "@angular/core";
import { FormGroup, FormControl, Validators } from "@angular/forms";
import { questionnaire } from "../../home-page/home-page/questionnaire_full";
import { ScorePdfMappingService } from "../../services/score-pdf-mapping/score-pdf-mapping.service";
import { DomSanitizer } from "@angular/platform-browser";
import { assessmentOptions } from "src/app/data/classifications";

@Component({
  selector: "app-questionaire-page",
  templateUrl: "./questionaire-page.component.html",
  styleUrls: ["./questionaire-page.component.scss"],
})
export class QuestionairePageComponent {
  questions: any[] = questionnaire;
  assessmentOptionsArr = assessmentOptions;
  pdfContent: any;
  questionsForm: FormGroup;

  constructor(
    private scorePdfMappingService: ScorePdfMappingService,
    private sanitizer: DomSanitizer
  ) {
    this.questionsForm = new FormGroup({
      gender: new FormControl(null, Validators.required),
      ageRange: new FormControl(null, Validators.required),
      language: new FormControl(null, Validators.required),
      class: new FormControl(null, Validators.required),
    });
    // Ensure questions is defined before iterating
    (this.questions ?? []).forEach((q) => {
      this.questionsForm.addControl(
        `question_${q.id}`,
        new FormControl(null, Validators.required)
      );
    });
  }

  getQuestionResponses(): { value: number; behaviorArea: "L" | "S" | "R" }[] {
    const responses: { value: number; behaviorArea: "L" | "S" | "R" }[] = [];

    this.questions.forEach((q) => {
      const controlName = `question_${q.id}`;
      const control = this.questionsForm.get(controlName);

      if (control) {
        responses.push({
          value: control.value,
          behaviorArea: q.behaviorArea as "L" | "S" | "R",
        });
      }
    });
    console.log("Responses:", responses);
    const pdfBuild = this.scorePdfMappingService.generateFilePattern(
      this.questionsForm.value.language,
      this.questionsForm.value.ageRange,
      this.questionsForm.value.gender,
      this.questionsForm.value.class,
      responses
    );
    this.pdfContent = this.sanitizer.bypassSecurityTrustHtml(pdfBuild.join(""));
    console.log("File Stuff:", this.pdfContent);
    return responses;
  }
}
